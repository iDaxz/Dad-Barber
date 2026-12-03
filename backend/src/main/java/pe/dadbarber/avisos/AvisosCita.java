package pe.dadbarber.avisos;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import pe.dadbarber.agenda.Reserva;
import pe.dadbarber.config.ReglasBarberia;

/**
 * Cuando el cliente reserva: se guarda el aviso para el panel (en la misma transacción que la cita)
 * y, una vez guardada la cita, se manda el detalle al WhatsApp del local. Si el WhatsApp falla,
 * la cita igual queda hecha y el panel muestra que el mensaje no llegó.
 */
@Service
public class AvisosCita {

    private static final Logger log = LoggerFactory.getLogger(AvisosCita.class);
    private static final Locale ES = Locale.forLanguageTag("es-PE");
    private static final DateTimeFormatter DIA_CORTO = DateTimeFormatter.ofPattern("EEE d", ES);
    private static final DateTimeFormatter DIA_LARGO = DateTimeFormatter.ofPattern("EEEE d 'de' MMMM", ES);
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    /** Lo que hace falta para escribir el aviso, ya con nombres legibles. */
    public record Cita(Reserva reserva, String servicio, String extra, String barbero, int minutos) {
    }

    /** Se publica dentro de la transacción y se atiende al confirmarse. */
    public record EnviarWhatsApp(UUID avisoId, String codigo, String mensaje) {
    }

    private final AvisoRepository avisos;
    private final WhatsAppLocal whatsapp;
    private final ReglasBarberia reglas;
    private final ApplicationEventPublisher eventos;
    private final AvisosPanel panel;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public AvisosCita(AvisoRepository avisos, WhatsAppLocal whatsapp, ReglasBarberia reglas,
            ApplicationEventPublisher eventos, AvisosPanel panel) {
        this.avisos = avisos;
        this.whatsapp = whatsapp;
        this.reglas = reglas;
        this.eventos = eventos;
        this.panel = panel;
    }

    /** Llamar dentro de la transacción que guarda la cita. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void citaNueva(Cita c, Instant ahora) {
        Aviso aviso = avisos.save(Aviso.deCita(c.reserva().getId(), textoPanel(c),
                whatsapp.activo() ? Aviso.WhatsApp.PENDIENTE : Aviso.WhatsApp.DESACTIVADO, ahora));
        // Al panel abierto le llega en el momento (cuando la cita ya quedó guardada)
        eventos.publishEvent(new CanalAvisos.AvisoNuevo(panel.aDto(aviso, c.reserva())));
        if (whatsapp.activo()) {
            eventos.publishEvent(new EnviarWhatsApp(aviso.getId(), c.reserva().getCodigo(), mensajeWhatsApp(c)));
        } else {
            log.info("WhatsApp del local sin configurar; la cita {} solo llega al panel", c.reserva().getCodigo());
        }
    }

    @Async
    @TransactionalEventListener
    public void enviar(EnviarWhatsApp e) {
        Aviso.WhatsApp resultado = Aviso.WhatsApp.FALLO;
        try {
            String url = "https://api.callmebot.com/whatsapp.php?phone=" + enc(whatsapp.telefono())
                    + "&text=" + enc(e.mensaje()) + "&apikey=" + enc(whatsapp.apikey());
            HttpResponse<String> r = http.send(
                    HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(20)).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            boolean ok = r.statusCode() / 100 == 2 && !r.body().toLowerCase(Locale.ROOT).contains("error");
            resultado = ok ? Aviso.WhatsApp.ENVIADO : Aviso.WhatsApp.FALLO;
            if (!ok) {
                log.warn("CallMeBot no envió la cita {} (HTTP {})", e.codigo(), r.statusCode());
            }
        } catch (Exception ex) {
            if (ex instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log.warn("No se pudo avisar por WhatsApp la cita {}: {}", e.codigo(), ex.toString());
        }
        Aviso.WhatsApp estado = resultado;
        avisos.findById(e.avisoId()).ifPresent(a -> {
            a.marcarWhatsapp(estado);
            avisos.save(a);
        });
    }

    /** Texto del panel (hoja de datos, 8): "Cita nueva · DB-7K3Q9 · Corte y barba con Diego · sáb 14, 16:30". */
    String textoPanel(Cita c) {
        ZonedDateTime inicio = c.reserva().getInicio().atZone(reglas.zonaHoraria());
        return "Cita nueva · " + c.reserva().getCodigo() + " · " + servicio(c) + " con " + c.barbero()
                + " · " + DIA_CORTO.format(inicio).replace(".", "") + ", " + HORA.format(inicio);
    }

    public String mensajeWhatsApp(Cita c) {
        Reserva r = c.reserva();
        ZonedDateTime inicio = r.getInicio().atZone(reglas.zonaHoraria());
        String dia = DIA_LARGO.format(inicio);
        String cel = r.getCelular();
        StringBuilder m = new StringBuilder()
                .append("*Cita nueva · ").append(r.getCodigo()).append("*\n")
                .append(servicio(c)).append(" con ").append(c.barbero()).append('\n')
                .append(Character.toUpperCase(dia.charAt(0))).append(dia.substring(1))
                .append(", ").append(HORA.format(inicio)).append(" (").append(c.minutos()).append(" min)\n")
                .append("Cliente: ").append(r.getCliente()).append('\n')
                .append("Celular: ").append(cel, 0, 3).append(' ').append(cel, 3, 6).append(' ').append(cel, 6, 9)
                .append(" · wa.me/51").append(cel).append('\n');
        if (r.getCorreo() != null) {
            m.append("Correo: ").append(r.getCorreo()).append('\n');
        }
        if (r.getNota() != null) {
            m.append("Nota: ").append(r.getNota()).append('\n');
        }
        return m.append("Total: S/ ").append(r.getPrecio().stripTrailingZeros().toPlainString()).toString();
    }

    private static String servicio(Cita c) {
        return c.extra() == null ? c.servicio() : c.servicio() + " + " + c.extra().toLowerCase(ES);
    }

    private static String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }
}
