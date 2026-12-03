package pe.dadbarber.panel;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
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

/**
 * Clientes para el panel. No hay tabla de clientes: un cliente es un celular, y su ficha sale de sus citas
 * (el nombre y el correo, de la cita más reciente). Así no hay nada que mantener a mano.
 */
@Service
public class PanelClientes {

    /** Visita = vino al local (completada, o en el local ahora). */
    private static final java.util.Set<Reserva.Estado> VINO =
            java.util.EnumSet.of(Reserva.Estado.COMPLETADA, Reserva.Estado.LLEGO);

    /** Próxima cita de un cliente, ya legible. */
    public record Proxima(String codigo, OffsetDateTime inicio, String barbero, String servicio) {
    }

    /**
     * Resumen de un cliente para la lista.
     * visitas: veces que vino; faltas: no asistió; gastado: suma de citas completadas.
     * barberoFrecuente / servicioFrecuente: con quién y qué se hace más (entre las visitas); null si aún no vino.
     * sinMarcar: citas que ya pasaron y siguen "confirmadas" o "en el local" (falta marcar cómo terminaron).
     * ultimaCita: día de su cita pasada más reciente que no se canceló (haya venido o no).
     */
    public record ClienteResumen(String celular, String nombre, String correo, int visitas, int faltas,
            int canceladas, BigDecimal gastado, LocalDate primeraCita, LocalDate ultimaVisita, Proxima proxima,
            String barberoFrecuente, String servicioFrecuente, int sinMarcar, LocalDate ultimaCita) {
    }

    /** La ficha completa: el resumen y todas sus citas, de la más nueva a la más vieja. */
    public record ClienteFicha(ClienteResumen resumen, List<PanelCitas.CitaPanel> citas) {
    }

    private final ReservaRepository reservas;
    private final BarberoRepository barberos;
    private final ServicioRepository servicios;
    private final PanelCitas citas;
    private final ReglasBarberia reglas;
    private final Clock reloj;

    public PanelClientes(ReservaRepository reservas, BarberoRepository barberos, ServicioRepository servicios,
            PanelCitas citas, ReglasBarberia reglas, Clock reloj) {
        this.reservas = reservas;
        this.barberos = barberos;
        this.servicios = servicios;
        this.citas = citas;
        this.reglas = reglas;
        this.reloj = reloj;
    }

    /** Todos los clientes, el que vino o reservó más recientemente primero. */
    @Transactional(readOnly = true)
    public List<ClienteResumen> clientes() {
        Nombres n = nombres();
        Instant ahora = Instant.now(reloj);
        return reservas.findAll().stream()
                .collect(Collectors.groupingBy(Reserva::getCelular))
                .values().stream()
                .map(lista -> {
                    List<Reserva> ordenadas = new ArrayList<>(lista);
                    ordenadas.sort(Comparator.comparing(Reserva::getInicio).reversed());
                    return resumen(ordenadas, n, ahora);
                })
                .sorted(Comparator.comparing(PanelClientes::recencia).reversed())
                .toList();
    }

    @Transactional(readOnly = true)
    public ClienteFicha ficha(String celular) {
        if (celular == null || !celular.matches("9\\d{8}")) {
            throw new ErrorAgenda(HttpStatus.BAD_REQUEST, "Ese celular no es válido.");
        }
        List<Reserva> lista = reservas.findByCelularOrderByInicioDesc(celular);
        if (lista.isEmpty()) {
            throw new ErrorAgenda(HttpStatus.NOT_FOUND, "No hay citas con ese celular.");
        }
        return new ClienteFicha(resumen(lista, nombres(), Instant.now(reloj)), citas.comoCitas(lista));
    }

    /** lista: de la más nueva a la más vieja. */
    private ClienteResumen resumen(List<Reserva> lista, Nombres n, Instant ahora) {
        Reserva reciente = lista.get(0);
        String correo = lista.stream().map(Reserva::getCorreo).filter(c -> c != null && !c.isBlank())
                .findFirst().orElse(null);
        List<Reserva> vino = lista.stream().filter(r -> VINO.contains(r.getEstado())).toList();
        int faltas = (int) lista.stream().filter(r -> r.getEstado() == Reserva.Estado.NO_ASISTIO).count();
        int canceladas = (int) lista.stream().filter(r -> r.getEstado() == Reserva.Estado.CANCELADA).count();
        BigDecimal gastado = lista.stream().filter(r -> r.getEstado() == Reserva.Estado.COMPLETADA)
                .map(Reserva::getPrecio).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
        Proxima proxima = lista.stream()
                .filter(r -> r.getEstado() == Reserva.Estado.CONFIRMADA && !r.getInicio().isBefore(ahora))
                .min(Comparator.comparing(Reserva::getInicio))
                .map(r -> new Proxima(r.getCodigo(), r.getInicio().atZone(reglas.zonaHoraria()).toOffsetDateTime(),
                        n.barbero(r.getBarberoId()), n.servicio(r.getServicioId())))
                .orElse(null);
        int sinMarcar = (int) lista.stream()
                .filter(r -> Reserva.Estado.ACTIVOS.contains(r.getEstado()) && r.getFin().isBefore(ahora)).count();
        LocalDate ultimaCita = lista.stream()
                .filter(r -> r.getEstado() != Reserva.Estado.CANCELADA && r.getInicio().isBefore(ahora))
                .findFirst().map(r -> dia(r.getInicio())).orElse(null);
        return new ClienteResumen(reciente.getCelular(), reciente.getCliente(), correo, vino.size(), faltas,
                canceladas, gastado, dia(lista.get(lista.size() - 1).getInicio()),
                vino.isEmpty() ? null : dia(vino.get(0).getInicio()), proxima,
                masFrecuente(vino, r -> n.barbero(r.getBarberoId())),
                masFrecuente(vino, r -> n.servicio(r.getServicioId())), sinMarcar, ultimaCita);
    }

    /** El valor que más se repite; si empatan, el más reciente (la lista viene de nueva a vieja). */
    private static String masFrecuente(List<Reserva> vino, Function<Reserva, String> valor) {
        if (vino.isEmpty()) {
            return null;
        }
        Map<String, Long> cuenta = vino.stream().collect(Collectors.groupingBy(valor, Collectors.counting()));
        long max = cuenta.values().stream().mapToLong(Long::longValue).max().orElse(0);
        return vino.stream().map(valor).filter(v -> cuenta.get(v) == max).findFirst().orElse(null);
    }

    /** Para ordenar la lista: la próxima cita, o si no, la última visita, o si no, la primera reserva. */
    private static LocalDate recencia(ClienteResumen c) {
        if (c.proxima() != null) {
            return c.proxima().inicio().toLocalDate();
        }
        return c.ultimaVisita() != null ? c.ultimaVisita() : c.primeraCita();
    }

    private LocalDate dia(Instant t) {
        return LocalDate.ofInstant(t, reglas.zonaHoraria());
    }

    private record Nombres(Map<String, String> barberos, Map<String, String> servicios) {
        String barbero(String id) { return barberos.getOrDefault(id, id); }
        String servicio(String id) { return servicios.getOrDefault(id, id); }
    }

    private Nombres nombres() {
        return new Nombres(
                barberos.findAll().stream().collect(Collectors.toMap(Barbero::getId, Barbero::getNombreCorto)),
                servicios.findAll().stream().collect(Collectors.toMap(Servicio::getId, Servicio::getNombre)));
    }
}
