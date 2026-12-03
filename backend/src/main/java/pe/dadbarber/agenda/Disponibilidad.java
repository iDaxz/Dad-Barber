package pe.dadbarber.agenda;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.dadbarber.catalog.Barbero;
import pe.dadbarber.catalog.BarberoRepository;
import pe.dadbarber.catalog.HorarioLocal;
import pe.dadbarber.catalog.HorarioLocalRepository;
import pe.dadbarber.catalog.Servicio;
import pe.dadbarber.catalog.ServicioRepository;
import pe.dadbarber.config.ReglasBarberia;

/**
 * Calcula las horas libres: bloques de 15 minutos dentro del horario del local y de los días
 * del barbero, con 1 hora de anticipación mínima y hasta 30 días, sin cruzarse con citas
 * activas ni con bloqueos vigentes de otros clientes.
 */
@Service
public class Disponibilidad {

    /** Servicio elegido (y complemento opcional) ya validados, con su duración y precio total. */
    public record Pedido(Servicio servicio, Servicio extra) {
        public int minutos() {
            return servicio.getMinutos() + (extra == null ? 0 : extra.getMinutos());
        }

        public java.math.BigDecimal precio() {
            return extra == null ? servicio.getPrecio() : servicio.getPrecio().add(extra.getPrecio());
        }
    }

    public record HorasBarbero(Barbero barbero, boolean atiende, List<LocalTime> horas) {
    }

    public record Dia(LocalDate fecha, boolean abierto, String aviso, int duracionMinutos, List<HorasBarbero> barberos) {
    }

    private final BarberoRepository barberos;
    private final ServicioRepository servicios;
    private final HorarioLocalRepository horarios;
    private final ReservaRepository reservas;
    private final BloqueoRepository bloqueos;
    private final ReglasBarberia reglas;
    private final Clock reloj;

    public Disponibilidad(BarberoRepository barberos, ServicioRepository servicios, HorarioLocalRepository horarios,
            ReservaRepository reservas, BloqueoRepository bloqueos, ReglasBarberia reglas, Clock reloj) {
        this.barberos = barberos;
        this.servicios = servicios;
        this.horarios = horarios;
        this.reservas = reservas;
        this.bloqueos = bloqueos;
        this.reglas = reglas;
        this.reloj = reloj;
    }

    public Pedido pedido(String servicioId, String extraId) {
        Servicio servicio = servicios.findById(servicioId).filter(Servicio::isActivo)
                .orElseThrow(() -> ErrorAgenda.noEncontrado("Ese servicio no existe."));
        if (servicio.isComplemento()) {
            throw ErrorAgenda.invalido(servicio.getNombre() + " se suma a otro servicio. Elige primero un corte o un afeitado.");
        }
        Servicio extra = null;
        if (extraId != null && !extraId.isBlank()) {
            extra = servicios.findById(extraId).filter(Servicio::isActivo)
                    .orElseThrow(() -> ErrorAgenda.noEncontrado("Ese complemento no existe."));
            if (!extra.isComplemento()) {
                throw ErrorAgenda.invalido("Solo se puede sumar un complemento, como el lavado y masaje.");
            }
        }
        return new Pedido(servicio, extra);
    }

    /**
     * Todo lo que hace falta para calcular horas en un rango de días, cargado en 4 consultas
     * (barberos con días, horario, citas y bloqueos); el cruce se hace en memoria.
     */
    private record Agenda(Map<Short, HorarioLocal> horario, Map<String, List<Reserva>> citas,
            Map<String, List<Bloqueo>> apartadas) {
        List<Reserva> citasDe(String id) { return citas.getOrDefault(id, List.of()); }
        List<Bloqueo> apartadasDe(String id) { return apartadas.getOrDefault(id, List.of()); }
    }

    private Agenda cargar(LocalDate desde, LocalDate hasta, Instant ahora) {
        var zona = reglas.zonaHoraria();
        Instant a = desde.atStartOfDay(zona).toInstant();
        Instant b = hasta.plusDays(1).atStartOfDay(zona).toInstant();
        Map<Short, HorarioLocal> horario = new HashMap<>();
        horarios.findAll().forEach(h -> horario.put(h.getDiaSemana(), h));
        Map<String, List<Reserva>> citas = new HashMap<>();
        reservas.activasEntre(a, b, Reserva.Estado.ACTIVOS)
                .forEach(r -> citas.computeIfAbsent(r.getBarberoId(), k -> new ArrayList<>()).add(r));
        Map<String, List<Bloqueo>> apartadas = new HashMap<>();
        bloqueos.vigentesEntre(a, b, ahora)
                .forEach(x -> apartadas.computeIfAbsent(x.getBarberoId(), k -> new ArrayList<>()).add(x));
        return new Agenda(horario, citas, apartadas);
    }

    @Transactional(readOnly = true)
    public Dia delDia(LocalDate fecha, Pedido pedido, Optional<String> soloBarbero) {
        Instant ahora = reloj.instant();
        List<Barbero> todos = barberos.activosConDias();
        List<Barbero> lista = soloBarbero
                .map(id -> todos.stream().filter(x -> x.getId().equals(id)).toList())
                .orElse(todos);
        if (lista.isEmpty()) {
            throw ErrorAgenda.noEncontrado("Ese barbero no existe.");
        }
        return calcularDia(fecha, pedido.minutos(), lista, cargar(fecha, fecha, ahora), ahora);
    }

    private Dia calcularDia(LocalDate fecha, int minutos, List<Barbero> lista, Agenda agenda, Instant ahora) {
        LocalDate hoy = LocalDate.ofInstant(ahora, reglas.zonaHoraria());
        if (fecha.isBefore(hoy)) {
            return cerrado(fecha, minutos, lista, "Esa fecha ya pasó.");
        }
        if (fecha.isAfter(hoy.plusDays(reglas.anticipacionMaximaDias()))) {
            return cerrado(fecha, minutos, lista,
                    "Reservamos hasta con " + reglas.anticipacionMaximaDias() + " días de anticipación.");
        }
        HorarioLocal horario = agenda.horario().get((short) fecha.getDayOfWeek().getValue());
        if (horario == null) {
            return cerrado(fecha, minutos, lista, "Ese día el local está cerrado.");
        }
        List<HorasBarbero> resultado = new ArrayList<>();
        for (Barbero b : lista) {
            if (!b.atiende(fecha.getDayOfWeek())) {
                resultado.add(new HorasBarbero(b, false, List.of()));
                continue;
            }
            resultado.add(new HorasBarbero(b, true,
                    horasLibres(fecha, horario, minutos, ahora, agenda.citasDe(b.getId()), agenda.apartadasDe(b.getId()))));
        }
        return new Dia(fecha, true, null, minutos, resultado);
    }

    public record Proxima(Barbero barbero, LocalDate fecha, LocalTime hora) {
    }

    /** Primera hora libre de cada barbero desde hoy, buscando hasta {@code dias} días adelante. */
    @Transactional(readOnly = true)
    public List<Proxima> proximas(Pedido pedido, int dias) {
        Instant ahora = reloj.instant();
        LocalDate hoy = LocalDate.ofInstant(ahora, reglas.zonaHoraria());
        List<Barbero> lista = barberos.activosConDias();
        Agenda agenda = cargar(hoy, hoy.plusDays(dias), ahora);
        Map<String, Proxima> pendientes = new LinkedHashMap<>();
        lista.forEach(b -> pendientes.put(b.getId(), new Proxima(b, null, null)));
        for (int i = 0; i <= dias && pendientes.values().stream().anyMatch(p -> p.fecha() == null); i++) {
            Dia dia = calcularDia(hoy.plusDays(i), pedido.minutos(), lista, agenda, ahora);
            for (HorasBarbero h : dia.barberos()) {
                Proxima actual = pendientes.get(h.barbero().getId());
                if (actual != null && actual.fecha() == null && !h.horas().isEmpty()) {
                    pendientes.put(h.barbero().getId(), new Proxima(h.barbero(), dia.fecha(), h.horas().get(0)));
                }
            }
        }
        return List.copyOf(pendientes.values());
    }

    /** ¿Esa hora exacta está libre para ese barbero? Se usa dentro de la transacción que bloquea al barbero. */
    boolean estaLibre(Barbero barbero, ZonedDateTime inicio, int minutos) {
        LocalDate fecha = inicio.toLocalDate();
        if (!barbero.atiende(fecha.getDayOfWeek())) {
            return false;
        }
        Optional<HorarioLocal> horario = horarios.findById((short) fecha.getDayOfWeek().getValue());
        if (horario.isEmpty()) {
            return false;
        }
        var zona = reglas.zonaHoraria();
        Instant ahora = reloj.instant();
        Instant abre = fecha.atTime(horario.get().getAbre()).atZone(zona).toInstant();
        Instant cierra = fecha.atTime(horario.get().getCierra()).atZone(zona).toInstant();
        var citas = reservas.cruces(barbero.getId(), abre, cierra, Reserva.Estado.ACTIVOS);
        var apartadas = bloqueos.cruces(barbero.getId(), abre, cierra, ahora);
        return horasLibres(fecha, horario.get(), minutos, ahora, citas, apartadas).contains(inicio.toLocalTime());
    }

    private List<LocalTime> horasLibres(LocalDate fecha, HorarioLocal horario, int minutos, Instant ahora,
            List<Reserva> citas, List<Bloqueo> apartadas) {
        var zona = reglas.zonaHoraria();
        Instant abre = fecha.atTime(horario.getAbre()).atZone(zona).toInstant();
        Instant cierra = fecha.atTime(horario.getCierra()).atZone(zona).toInstant();
        Instant minimo = ahora.plusSeconds(reglas.anticipacionMinimaMinutos() * 60L);

        List<LocalTime> horas = new ArrayList<>();
        long paso = reglas.bloqueMinutos() * 60L;
        long duracion = minutos * 60L;
        for (Instant t = abre; !t.plusSeconds(duracion).isAfter(cierra); t = t.plusSeconds(paso)) {
            if (t.isBefore(minimo)) {
                continue;
            }
            Instant fin = t.plusSeconds(duracion);
            Instant inicio = t;
            boolean ocupado = citas.stream().anyMatch(r -> r.getInicio().isBefore(fin) && r.getFin().isAfter(inicio))
                    || apartadas.stream().anyMatch(b -> b.getInicio().isBefore(fin) && b.getFin().isAfter(inicio));
            if (!ocupado) {
                horas.add(LocalTime.ofInstant(t, zona));
            }
        }
        return horas;
    }

    private Dia cerrado(LocalDate fecha, int minutos, List<Barbero> lista, String aviso) {
        return new Dia(fecha, false, aviso, minutos,
                lista.stream().map(b -> new HorasBarbero(b, false, List.of())).toList());
    }
}
