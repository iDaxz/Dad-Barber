package pe.dadbarber.agenda;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.dadbarber.avisos.AvisosCita;
import pe.dadbarber.catalog.Barbero;
import pe.dadbarber.catalog.BarberoRepository;
import pe.dadbarber.config.ReglasBarberia;

/**
 * Flujo de reserva: apartar una hora (5 minutos) y confirmarla con los datos del cliente.
 * Cada operación bloquea la fila del barbero, así dos clientes no pueden quedarse con la misma
 * hora; la restricción reserva_sin_cruce de la base es la última garantía.
 */
@Service
public class Reservas {

    public static final String PRIMERO_LIBRE = "primero-libre";
    private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("EEEE d", Locale.forLanguageTag("es-PE"));

    public record Datos(String cliente, String celular, String correo, String nota) {
    }

    private final Disponibilidad disponibilidad;
    private final BarberoRepository barberos;
    private final ReservaRepository reservas;
    private final BloqueoRepository bloqueos;
    private final CodigoReserva codigos;
    private final ReglasBarberia reglas;
    private final AvisosCita avisos;
    private final Clock reloj;

    public Reservas(Disponibilidad disponibilidad, BarberoRepository barberos, ReservaRepository reservas,
            BloqueoRepository bloqueos, CodigoReserva codigos, ReglasBarberia reglas, AvisosCita avisos, Clock reloj) {
        this.disponibilidad = disponibilidad;
        this.barberos = barberos;
        this.reservas = reservas;
        this.bloqueos = bloqueos;
        this.codigos = codigos;
        this.reglas = reglas;
        this.avisos = avisos;
        this.reloj = reloj;
    }

    /** Aparta la hora por 5 minutos. Con "primero-libre" asigna al primer barbero libre, en el orden del local. */
    @Transactional
    public Bloqueo apartar(String servicioId, String extraId, String barberoId, LocalDateTime inicioLocal) {
        Disponibilidad.Pedido pedido = disponibilidad.pedido(servicioId, extraId);
        Instant ahora = reloj.instant();
        ZonedDateTime inicio = inicioLocal.atZone(reglas.zonaHoraria());
        bloqueos.borrarVencidos(ahora);

        List<String> candidatos = PRIMERO_LIBRE.equals(barberoId)
                ? barberos.findByActivoTrueOrderByOrden().stream().map(Barbero::getId).toList()
                : List.of(barberoId);

        for (String id : candidatos) {
            Barbero barbero = barberos.bloquear(id)
                    .filter(Barbero::isActivo)
                    .orElseThrow(() -> ErrorAgenda.noEncontrado("Ese barbero no existe."));
            if (disponibilidad.estaLibre(barbero, inicio, pedido.minutos())) {
                Instant desde = inicio.toInstant();
                return bloqueos.save(new Bloqueo(barbero.getId(), pedido.servicio().getId(),
                        pedido.extra() == null ? null : pedido.extra().getId(),
                        desde, desde.plusSeconds(pedido.minutos() * 60L),
                        ahora, ahora.plusSeconds(reglas.bloqueoMinutos() * 60L)));
            }
        }
        throw ErrorAgenda.conflicto("Esa hora acaba de tomarse. Elige otra.");
    }

    @Transactional
    public void liberar(UUID token) {
        bloqueos.deleteById(token);
    }

    @Transactional
    public Reserva confirmar(UUID token, Datos datos) {
        Instant ahora = reloj.instant();
        Bloqueo bloqueo = bloqueos.findById(token)
                .filter(b -> b.vigente(ahora))
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.GONE,
                        "Tu hora se liberó porque pasaron " + reglas.bloqueoMinutos() + " minutos. Elígela de nuevo."));

        Barbero barbero = barberos.bloquear(bloqueo.getBarberoId())
                .orElseThrow(() -> ErrorAgenda.noEncontrado("Ese barbero no existe."));

        var zona = reglas.zonaHoraria();
        LocalDate dia = LocalDate.ofInstant(bloqueo.getInicio(), zona);
        long otras = reservas.contarDelCelular(datos.celular(),
                dia.atStartOfDay(zona).toInstant(), dia.plusDays(1).atStartOfDay(zona).toInstant(),
                Reserva.Estado.ACTIVOS);
        if (otras > 0) {
            throw ErrorAgenda.conflicto("Ya tienes una cita el " + DIA.format(dia)
                    + ". Para cambiarla, escríbenos por WhatsApp con tu código.");
        }

        Disponibilidad.Pedido pedido = disponibilidad.pedido(bloqueo.getServicioId(), bloqueo.getExtraId());
        String codigo = codigoLibre();
        try {
            Reserva reserva = reservas.saveAndFlush(new Reserva(codigo, bloqueo, pedido.precio(),
                    datos.cliente(), datos.celular(), datos.correo(), datos.nota(), ahora));
            bloqueos.delete(bloqueo);
            // Aviso al panel y al WhatsApp del local (el envío sale recién cuando la cita queda guardada)
            avisos.citaNueva(new AvisosCita.Cita(reserva, pedido.servicio().getNombre(),
                    pedido.extra() == null ? null : pedido.extra().getNombre(),
                    barbero.getNombreCorto(), pedido.minutos()), ahora);
            return reserva;
        } catch (DataIntegrityViolationException cruce) {
            // reserva_sin_cruce: otra cita activa ocupa ese sillón a esa hora
            throw ErrorAgenda.conflicto("Esa hora acaba de tomarse. Elige otra.");
        }
    }

    private String codigoLibre() {
        for (int i = 0; i < 10; i++) {
            String codigo = codigos.nuevo();
            if (!reservas.existsByCodigo(codigo)) {
                return codigo;
            }
        }
        throw new IllegalStateException("No se pudo generar un código de reserva libre");
    }
}
