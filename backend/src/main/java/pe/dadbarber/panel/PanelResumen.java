package pe.dadbarber.panel;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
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
import pe.dadbarber.pedidos.Pedido;
import pe.dadbarber.pedidos.PedidoRepository;

/**
 * Resumen del panel: cómo le fue a la barbería en un período, comparado con el anterior.
 * Todo sale de las citas y los pedidos; solo cuenta lo que se marcó en el panel.
 *
 * Períodos (días de Lima): "semana" = lunes hasta hoy; "mes" = día 1 hasta hoy; "mes-pasado" = el mes anterior
 * completo. La comparación usa el mismo tramo del período anterior (lunes a hoy de la semana pasada, del 1 al
 * mismo día del mes pasado), para no comparar una semana a medias con una completa.
 */
@Service
public class PanelResumen {

    public enum Periodo {
        SEMANA("semana"), MES("mes"), MES_PASADO("mes-pasado");

        private final String clave;

        Periodo(String clave) {
            this.clave = clave;
        }

        public String clave() {
            return clave;
        }

        public static Periodo de(String clave) {
            for (Periodo p : values()) {
                if (p.clave.equals(clave)) {
                    return p;
                }
            }
            throw new ErrorAgenda(HttpStatus.BAD_REQUEST, "Elige semana, mes o mes pasado.");
        }
    }

    /** Lo que entró: citas completadas + pedidos entregados. */
    public record Ingresos(BigDecimal total, BigDecimal citas, BigDecimal pedidos) {
    }

    /**
     * atendidas = completadas; faltas = no asistió; sinMarcar = ya pasaron y siguen confirmadas o "llegó";
     * porVenir = de hoy, todavía no llega su hora.
     */
    public record Citas(int atendidas, int faltas, int canceladas, int sinMarcar, int porVenir) {
    }

    public record PorBarbero(String id, String nombre, int citas, BigDecimal ingresos) {
    }

    public record Servicio5(String nombre, int veces) {
    }

    public record ProductoVendido(String id, String nombre, int unidades, BigDecimal total) {
    }

    /** De los que vinieron en el período: cuántos venían por primera vez y cuántos ya eran clientes. */
    public record Clientes(int atendidos, int nuevos, int volvieron) {
    }

    /** dia: ISO 1 = lunes … 7 = domingo. Citas que no se cancelaron. */
    public record PorDia(int dia, int citas) {
    }

    public record Resumen(String periodo, LocalDate desde, LocalDate hasta, LocalDate anteriorDesde,
            LocalDate anteriorHasta, Ingresos ingresos, Ingresos ingresosAnterior, Citas citas,
            Citas citasAnterior, List<PorBarbero> barberos, List<Servicio5> servicios,
            List<ProductoVendido> productos, Clientes clientes, List<PorDia> dias) {
    }

    private final ReservaRepository reservas;
    private final PedidoRepository pedidos;
    private final BarberoRepository barberos;
    private final ServicioRepository servicios;
    private final ReglasBarberia reglas;
    private final Clock reloj;

    public PanelResumen(ReservaRepository reservas, PedidoRepository pedidos, BarberoRepository barberos,
            ServicioRepository servicios, ReglasBarberia reglas, Clock reloj) {
        this.reservas = reservas;
        this.pedidos = pedidos;
        this.barberos = barberos;
        this.servicios = servicios;
        this.reglas = reglas;
        this.reloj = reloj;
    }

    @Transactional(readOnly = true)
    public Resumen de(Periodo periodo) {
        LocalDate hoy = LocalDate.now(reloj.withZone(reglas.zonaHoraria()));
        LocalDate desde;
        LocalDate hasta;
        LocalDate antDesde;
        LocalDate antHasta;
        switch (periodo) {
            case SEMANA -> {
                desde = hoy.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                hasta = hoy;
                antDesde = desde.minusWeeks(1);
                antHasta = hasta.minusWeeks(1);
            }
            case MES -> {
                desde = hoy.withDayOfMonth(1);
                hasta = hoy;
                antDesde = desde.minusMonths(1);
                // Del 1 al mismo día del mes pasado (si el mes pasado fue más corto, hasta su último día)
                antHasta = antDesde.withDayOfMonth(Math.min(hoy.getDayOfMonth(), antDesde.lengthOfMonth()));
            }
            default -> {
                desde = hoy.withDayOfMonth(1).minusMonths(1);
                hasta = desde.with(TemporalAdjusters.lastDayOfMonth());
                antDesde = desde.minusMonths(1);
                antHasta = antDesde.with(TemporalAdjusters.lastDayOfMonth());
            }
        }

        Instant ini = inicio(desde);
        Instant fin = inicio(hasta.plusDays(1));
        Instant ahora = reloj.instant();
        List<Reserva> citas = reservas.findByInicioGreaterThanEqualAndInicioLessThanOrderByInicioAsc(ini, fin);
        List<Reserva> citasAnt = reservas.findByInicioGreaterThanEqualAndInicioLessThanOrderByInicioAsc(
                inicio(antDesde), inicio(antHasta.plusDays(1)));
        List<Pedido> entregados = pedidos.findByEstadoAndCambiadoGreaterThanEqualAndCambiadoLessThan(
                Pedido.Estado.ENTREGADO, ini, fin);
        List<Pedido> entregadosAnt = pedidos.findByEstadoAndCambiadoGreaterThanEqualAndCambiadoLessThan(
                Pedido.Estado.ENTREGADO, inicio(antDesde), inicio(antHasta.plusDays(1)));

        return new Resumen(periodo.clave(), desde, hasta, antDesde, antHasta,
                ingresos(citas, entregados), ingresos(citasAnt, entregadosAnt),
                contar(citas, ahora), contar(citasAnt, ahora),
                porBarbero(citas), masReservados(citas), masVendidos(entregados),
                clientes(citas, ini), porDia(citas));
    }

    private Instant inicio(LocalDate dia) {
        return dia.atStartOfDay(reglas.zonaHoraria()).toInstant();
    }

    private static boolean completada(Reserva r) {
        return r.getEstado() == Reserva.Estado.COMPLETADA;
    }

    private static Ingresos ingresos(List<Reserva> citas, List<Pedido> entregados) {
        BigDecimal deCitas = citas.stream().filter(PanelResumen::completada).map(Reserva::getPrecio)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal dePedidos = entregados.stream().map(Pedido::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new Ingresos(deCitas.add(dePedidos), deCitas, dePedidos);
    }

    private static Citas contar(List<Reserva> citas, Instant ahora) {
        int atendidas = 0;
        int faltas = 0;
        int canceladas = 0;
        int sinMarcar = 0;
        int porVenir = 0;
        for (Reserva r : citas) {
            switch (r.getEstado()) {
                case COMPLETADA -> atendidas++;
                case NO_ASISTIO -> faltas++;
                case CANCELADA -> canceladas++;
                case CONFIRMADA, LLEGO -> {
                    if (r.getFin().isAfter(ahora)) {
                        porVenir++;
                    } else {
                        sinMarcar++;
                    }
                }
            }
        }
        return new Citas(atendidas, faltas, canceladas, sinMarcar, porVenir);
    }

    /** Todos los barberos visibles (aunque no hayan atendido) y los ocultos que sí atendieron, en el orden del local. */
    private List<PorBarbero> porBarbero(List<Reserva> citas) {
        Map<String, List<Reserva>> hechas = citas.stream().filter(PanelResumen::completada)
                .collect(Collectors.groupingBy(Reserva::getBarberoId));
        List<PorBarbero> lista = new ArrayList<>();
        for (Barbero b : barberos.findAll(org.springframework.data.domain.Sort.by("orden"))) {
            List<Reserva> suyas = hechas.getOrDefault(b.getId(), List.of());
            if (b.isActivo() || !suyas.isEmpty()) {
                lista.add(new PorBarbero(b.getId(), b.getNombreCorto(), suyas.size(),
                        suyas.stream().map(Reserva::getPrecio).reduce(BigDecimal.ZERO, BigDecimal::add)));
            }
        }
        return lista;
    }

    /** Los 5 servicios más reservados (sin contar cancelaciones). */
    private List<Servicio5> masReservados(List<Reserva> citas) {
        Map<String, String> nombres = servicios.findAll().stream()
                .collect(Collectors.toMap(Servicio::getId, Servicio::getNombre));
        Map<String, Long> veces = citas.stream().filter(r -> r.getEstado() != Reserva.Estado.CANCELADA)
                .collect(Collectors.groupingBy(Reserva::getServicioId, LinkedHashMap::new, Collectors.counting()));
        return veces.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(5)
                .map(e -> new Servicio5(nombres.getOrDefault(e.getKey(), e.getKey()), e.getValue().intValue()))
                .toList();
    }

    /** Los 5 productos con más unidades entregadas. */
    private static List<ProductoVendido> masVendidos(List<Pedido> entregados) {
        Map<String, List<Pedido>> porProducto = entregados.stream()
                .collect(Collectors.groupingBy(Pedido::getProductoId));
        return porProducto.values().stream()
                .map(l -> new ProductoVendido(l.getFirst().getProductoId(),
                        // El nombre del pedido más reciente (por si el producto se renombró)
                        l.stream().max(Comparator.comparing(Pedido::getCambiado)).orElseThrow().getProducto(),
                        l.stream().mapToInt(Pedido::getCantidad).sum(),
                        l.stream().map(Pedido::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add)))
                .sorted(Comparator.comparingInt(ProductoVendido::unidades).reversed())
                .limit(5)
                .toList();
    }

    private Clientes clientes(List<Reserva> citas, Instant ini) {
        Set<String> vinieron = citas.stream().filter(PanelResumen::completada).map(Reserva::getCelular)
                .collect(Collectors.toSet());
        if (vinieron.isEmpty()) {
            return new Clientes(0, 0, 0);
        }
        Map<String, Instant> primera = new HashMap<>();
        for (Object[] fila : reservas.primeraVisita(vinieron)) {
            primera.put((String) fila[0], (Instant) fila[1]);
        }
        int nuevos = (int) vinieron.stream().filter(c -> !primera.getOrDefault(c, ini).isBefore(ini)).count();
        return new Clientes(vinieron.size(), nuevos, vinieron.size() - nuevos);
    }

    /** Lunes a sábado siempre; el domingo solo si hubo citas (el local cierra). */
    private List<PorDia> porDia(List<Reserva> citas) {
        Map<Integer, Long> porDia = citas.stream().filter(r -> r.getEstado() != Reserva.Estado.CANCELADA)
                .collect(Collectors.groupingBy(
                        r -> r.getInicio().atZone(reglas.zonaHoraria()).getDayOfWeek().getValue(),
                        Collectors.counting()));
        List<PorDia> lista = new ArrayList<>();
        for (int d = 1; d <= 7; d++) {
            long n = porDia.getOrDefault(d, 0L);
            if (d < 7 || n > 0) {
                lista.add(new PorDia(d, (int) n));
            }
        }
        return lista;
    }
}
