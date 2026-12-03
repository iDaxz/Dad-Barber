package pe.dadbarber.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.dadbarber.agenda.Bloqueo;
import pe.dadbarber.agenda.Disponibilidad;
import pe.dadbarber.agenda.Reserva;
import pe.dadbarber.agenda.Reservas;
import pe.dadbarber.catalog.BarberoRepository;
import pe.dadbarber.catalog.ServicioRepository;
import pe.dadbarber.config.ReglasBarberia;

/** Disponibilidad y reserva: horas libres → apartar 5 minutos → confirmar con código. */
@RestController
@RequestMapping("/api")
public class AgendaApi {

    private static final java.time.format.DateTimeFormatter HH_MM = java.time.format.DateTimeFormatter.ofPattern("HH:mm");

    // ---- Disponibilidad ----

    /** Horas en formato HH:mm, hora de Lima. */
    public record HorasDto(String barberoId, String nombre, boolean atiende, List<String> horas) {
    }

    public record DiaDto(LocalDate fecha, boolean abierto, String aviso, int duracionMinutos, List<HorasDto> barberos) {
    }

    // ---- Bloqueo ----

    public record ApartarPedido(
            @NotBlank(message = "Elige un servicio.") String servicio,
            String extra,
            @NotBlank(message = "Elige un barbero o el primero libre.") String barbero,
            @NotNull(message = "Elige una hora.") LocalDateTime inicio) {
    }

    public record BloqueoDto(UUID token, String barberoId, String barbero, OffsetDateTime inicio,
            OffsetDateTime fin, OffsetDateTime expira) {
    }

    // ---- Confirmación ----

    public record ConfirmarPedido(
            @NotNull UUID token,
            @NotBlank(message = "Escribe tu nombre para saber a quién llamar.")
            @Size(min = 2, max = 80, message = "Escribe tu nombre para saber a quién llamar.") String nombre,
            @NotBlank(message = "Escribe un celular de 9 dígitos que empiece en 9.")
            @Pattern(regexp = "^9\\d{8}$", message = "Escribe un celular de 9 dígitos que empiece en 9.") String celular,
            @Email(message = "Revisa el correo, falta la @ o el dominio.") String correo,
            @Size(max = 300, message = "La nota puede tener hasta 300 caracteres.") String nota) {
    }

    public record TicketDto(String codigo, String estado, String servicio, String extra, String barbero,
            OffsetDateTime inicio, OffsetDateTime fin, BigDecimal precio, String cliente) {
    }

    private final Disponibilidad disponibilidad;
    private final Reservas reservas;
    private final BarberoRepository barberos;
    private final ServicioRepository servicios;
    private final ReglasBarberia reglas;

    public AgendaApi(Disponibilidad disponibilidad, Reservas reservas, BarberoRepository barberos,
            ServicioRepository servicios, ReglasBarberia reglas) {
        this.disponibilidad = disponibilidad;
        this.reservas = reservas;
        this.barberos = barberos;
        this.servicios = servicios;
        this.reglas = reglas;
    }

    /** Horas libres de un día para un servicio (y complemento opcional), de todos los barberos o de uno. */
    @GetMapping("/disponibilidad")
    public DiaDto disponibilidad(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam String servicio,
            @RequestParam(required = false) String extra,
            @RequestParam(required = false) String barbero) {
        var pedido = disponibilidad.pedido(servicio, extra);
        var dia = disponibilidad.delDia(fecha, pedido,
                Optional.ofNullable(barbero).filter(b -> !b.isBlank() && !Reservas.PRIMERO_LIBRE.equals(b)));
        return new DiaDto(dia.fecha(), dia.abierto(), dia.aviso(), dia.duracionMinutos(),
                dia.barberos().stream()
                        .map(h -> new HorasDto(h.barbero().getId(), h.barbero().getNombre(), h.atiende(),
                                h.horas().stream().map(HH_MM::format).toList()))
                        .toList());
    }

    /** fecha y hora en null: no tiene horas libres en los próximos 14 días. */
    public record ProximaDto(String barberoId, LocalDate fecha, String hora) {
    }

    /** Próxima hora libre de cada barbero para un servicio (por defecto, el corte clásico). */
    @GetMapping("/barberos/proximas")
    public List<ProximaDto> proximas(@RequestParam(defaultValue = "corte-clasico") String servicio) {
        return disponibilidad.proximas(disponibilidad.pedido(servicio, null), 14).stream()
                .map(p -> new ProximaDto(p.barbero().getId(), p.fecha(), p.hora() == null ? null : HH_MM.format(p.hora())))
                .toList();
    }

    @PostMapping("/reservas/bloqueos")
    @ResponseStatus(HttpStatus.CREATED)
    public BloqueoDto apartar(@Valid @RequestBody ApartarPedido pedido) {
        Bloqueo b = reservas.apartar(pedido.servicio(), pedido.extra(), pedido.barbero(), pedido.inicio());
        String nombre = barberos.findById(b.getBarberoId()).map(x -> x.getNombre()).orElse(b.getBarberoId());
        return new BloqueoDto(b.getToken(), b.getBarberoId(), nombre,
                enLima(b.getInicio()), enLima(b.getFin()), enLima(b.getExpira()));
    }

    @DeleteMapping("/reservas/bloqueos/{token}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void liberar(@PathVariable UUID token) {
        reservas.liberar(token);
    }

    @PostMapping("/reservas")
    @ResponseStatus(HttpStatus.CREATED)
    public TicketDto confirmar(@Valid @RequestBody ConfirmarPedido p) {
        Reserva r = reservas.confirmar(p.token(), new Reservas.Datos(
                p.nombre().trim(), p.celular(), vacioANulo(p.correo()), vacioANulo(p.nota())));
        return new TicketDto(r.getCodigo(), r.getEstado().name(),
                nombreServicio(r.getServicioId()), r.getExtraId() == null ? null : nombreServicio(r.getExtraId()),
                barberos.findById(r.getBarberoId()).map(x -> x.getNombre()).orElse(r.getBarberoId()),
                enLima(r.getInicio()), enLima(r.getFin()), r.getPrecio(), r.getCliente());
    }

    private String nombreServicio(String id) {
        return servicios.findById(id).map(s -> s.getNombre()).orElse(id);
    }

    private OffsetDateTime enLima(java.time.Instant t) {
        return t.atZone(reglas.zonaHoraria()).toOffsetDateTime();
    }

    private static String vacioANulo(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
