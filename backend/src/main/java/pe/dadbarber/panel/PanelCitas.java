package pe.dadbarber.panel;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.dadbarber.agenda.ErrorAgenda;
import pe.dadbarber.agenda.Reserva;
import pe.dadbarber.agenda.ReservaRepository;
import pe.dadbarber.catalog.Barbero;
import pe.dadbarber.catalog.BarberoRepository;
import pe.dadbarber.catalog.Servicio;
import pe.dadbarber.catalog.ServicioRepository;
import pe.dadbarber.config.ReglasBarberia;

/** Citas para el panel: la lista de un rango de días y el cambio de estado. */
@Service
public class PanelCitas {

    /** Hasta 6 semanas por consulta (la agenda pide una semana; el resumen, un mes). */
    static final int MAXIMO_DIAS = 42;

    /** Una cita con todo lo que el panel muestra, ya con nombres legibles. Horas con el desfase de Lima. */
    public record CitaPanel(String codigo, Reserva.Estado estado, List<Reserva.Estado> siguientes,
            String barberoId, String barbero, String servicio, String extra, int minutos,
            OffsetDateTime inicio, OffsetDateTime fin, BigDecimal precio,
            String cliente, String celular, String correo, String nota, OffsetDateTime creado) {
    }

    private final ReservaRepository reservas;
    private final BarberoRepository barberos;
    private final ServicioRepository servicios;
    private final ReglasBarberia reglas;

    public PanelCitas(ReservaRepository reservas, BarberoRepository barberos, ServicioRepository servicios,
            ReglasBarberia reglas) {
        this.reservas = reservas;
        this.barberos = barberos;
        this.servicios = servicios;
        this.reglas = reglas;
    }

    /** Citas que empiezan entre dos días de Lima (ambos incluidos), en cualquier estado. */
    @Transactional(readOnly = true)
    public List<CitaPanel> entre(LocalDate desde, LocalDate hasta) {
        if (hasta.isBefore(desde)) {
            throw new ErrorAgenda(HttpStatus.BAD_REQUEST, "La fecha final no puede ir antes de la inicial.");
        }
        if (desde.plusDays(MAXIMO_DIAS).isBefore(hasta)) {
            throw new ErrorAgenda(HttpStatus.BAD_REQUEST, "Elige un rango de hasta 6 semanas.");
        }
        Instant ini = desde.atStartOfDay(reglas.zonaHoraria()).toInstant();
        Instant fin = hasta.plusDays(1).atStartOfDay(reglas.zonaHoraria()).toInstant();
        Nombres n = nombres();
        return reservas.findByInicioGreaterThanEqualAndInicioLessThanOrderByInicioAsc(ini, fin).stream()
                .map(r -> aDto(r, n))
                .toList();
    }

    @Transactional
    public CitaPanel cambiarEstado(String codigo, Reserva.Estado nuevo) {
        Reserva r = reservas.findByCodigo(codigo)
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND, "No encontramos la cita " + codigo + "."));
        if (!r.getEstado().siguientes().contains(nuevo)) {
            throw new ErrorAgenda(HttpStatus.CONFLICT, "La cita está " + texto(r.getEstado())
                    + " y no puede pasar a " + texto(nuevo) + ". Recarga para ver su estado actual.");
        }
        r.cambiarEstado(nuevo);
        return aDto(reservas.save(r), nombres());
    }

    /** Varias reservas ya leídas, con nombres legibles (para la ficha de un cliente). */
    List<CitaPanel> comoCitas(List<Reserva> lista) {
        Nombres n = nombres();
        return lista.stream().map(r -> aDto(r, n)).toList();
    }

    /** "confirmada", "no asistió"… para los mensajes. */
    static String texto(Reserva.Estado e) {
        return switch (e) {
            case CONFIRMADA -> "confirmada";
            case LLEGO -> "en el local";
            case COMPLETADA -> "completada";
            case NO_ASISTIO -> "marcada como no asistió";
            case CANCELADA -> "cancelada";
        };
    }

    private record Nombres(Map<String, Barbero> barberos, Map<String, Servicio> servicios) {
    }

    private Nombres nombres() {
        return new Nombres(
                barberos.findAll().stream().collect(Collectors.toMap(Barbero::getId, Function.identity())),
                servicios.findAll().stream().collect(Collectors.toMap(Servicio::getId, Function.identity())));
    }

    private CitaPanel aDto(Reserva r, Nombres n) {
        Servicio s = n.servicios().get(r.getServicioId());
        Servicio x = r.getExtraId() == null ? null : n.servicios().get(r.getExtraId());
        Barbero b = n.barberos().get(r.getBarberoId());
        int minutos = (int) java.time.Duration.between(r.getInicio(), r.getFin()).toMinutes();
        return new CitaPanel(r.getCodigo(), r.getEstado(), List.copyOf(r.getEstado().siguientes()),
                r.getBarberoId(), b == null ? r.getBarberoId() : b.getNombre(),
                s == null ? r.getServicioId() : s.getNombre(), x == null ? null : x.getNombre(), minutos,
                enLima(r.getInicio()), enLima(r.getFin()), r.getPrecio(),
                r.getCliente(), r.getCelular(), r.getCorreo(), r.getNota(), enLima(r.getCreado()));
    }

    private OffsetDateTime enLima(Instant t) {
        return t.atZone(reglas.zonaHoraria()).toOffsetDateTime();
    }
}
