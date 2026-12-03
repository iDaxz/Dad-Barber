package pe.dadbarber.pedidos;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.dadbarber.agenda.CodigoReserva;
import pe.dadbarber.agenda.ErrorAgenda;
import pe.dadbarber.agenda.ReservaRepository;
import pe.dadbarber.avisos.AvisosPedido;
import pe.dadbarber.catalog.Producto;
import pe.dadbarber.catalog.ProductoRepository;
import pe.dadbarber.config.ReglasBarberia;

/**
 * Pedidos de productos: el cliente los hace desde la web (nombre + celular) y el local los atiende en el panel.
 * El stock baja al separar el producto (o al entregarlo sin separar) y vuelve si se cancela uno ya separado.
 */
@Service
public class Pedidos {

    /** Tope por pedido, igual que el selector de cantidad de la ficha. */
    public static final int MAXIMO_UNIDADES = 10;
    /** Pedidos nuevos (sin atender) que puede tener un mismo celular: frena pedidos de juego o repetidos. */
    static final int MAXIMO_NUEVOS = 3;
    /** Entregados y cancelados que el panel sigue mostrando. */
    static final int DIAS_HISTORIAL = 30;

    public record Datos(String productoId, int cantidad, String cliente, String celular) {
    }

    /**
     * Un pedido como lo ve el panel. stock = el del producto hoy; esCliente = el celular tiene citas
     * (su ficha existe en Clientes).
     */
    public record PedidoPanel(String codigo, Pedido.Estado estado, List<Pedido.Estado> siguientes,
            String productoId, String producto, String foto, BigDecimal precio, int cantidad, BigDecimal total,
            String cliente, String celular, OffsetDateTime creado, OffsetDateTime cambiado,
            int stock, boolean esCliente) {
    }

    private final PedidoRepository pedidos;
    private final ProductoRepository productos;
    private final ReservaRepository reservas;
    private final CodigoReserva codigos;
    private final AvisosPedido avisos;
    private final ReglasBarberia reglas;
    private final Clock reloj;

    public Pedidos(PedidoRepository pedidos, ProductoRepository productos, ReservaRepository reservas,
            CodigoReserva codigos, AvisosPedido avisos, ReglasBarberia reglas, Clock reloj) {
        this.pedidos = pedidos;
        this.productos = productos;
        this.reservas = reservas;
        this.codigos = codigos;
        this.avisos = avisos;
        this.reglas = reglas;
        this.reloj = reloj;
    }

    // ---- Web ----

    @Transactional
    public Pedido crear(Datos d) {
        Producto p = productos.findById(d.productoId())
                .filter(Producto::isActivo)
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND,
                        "Ese producto ya no está a la venta. Revisa el catálogo."));
        if (p.getStock() <= 0) {
            throw new ErrorAgenda(HttpStatus.CONFLICT, "Se acaba de agotar. Escríbenos y te avisamos cuando vuelva.");
        }
        if (d.cantidad() > p.getStock()) {
            throw new ErrorAgenda(HttpStatus.CONFLICT, "Solo nos quedan " + p.getStock() + ". Baja la cantidad.");
        }
        if (pedidos.countByCelularAndEstado(d.celular(), Pedido.Estado.NUEVO) >= MAXIMO_NUEVOS) {
            throw new ErrorAgenda(HttpStatus.CONFLICT, "Ya tienes " + MAXIMO_NUEVOS
                    + " pedidos esperando respuesta. Escríbenos por WhatsApp y los vemos juntos.");
        }
        Instant ahora = reloj.instant();
        Pedido pedido = pedidos.save(new Pedido(codigoLibre(), p.getId(), p.getNombre() + " " + p.getTamano(),
                p.getPrecio(), d.cantidad(), d.cliente(), d.celular(), ahora));
        avisos.pedidoNuevo(pedido, ahora);
        return pedido;
    }

    // ---- Panel ----

    /** En curso (nuevos y separados) de cualquier fecha, más los cerrados de los últimos 30 días. */
    @Transactional(readOnly = true)
    public List<PedidoPanel> paraElPanel() {
        return aDtos(pedidos.paraElPanel(reloj.instant().minus(DIAS_HISTORIAL, ChronoUnit.DAYS)));
    }

    /** Todos los pedidos de un celular (ficha del cliente). */
    @Transactional(readOnly = true)
    public List<PedidoPanel> delCelular(String celular) {
        return aDtos(pedidos.findByCelularOrderByCreadoDesc(celular));
    }

    @Transactional
    public PedidoPanel cambiarEstado(String codigo, Pedido.Estado nuevo) {
        Pedido pedido = pedidos.findByCodigo(codigo)
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND, "No encontramos el pedido " + codigo + "."));
        Pedido.Estado antes = pedido.getEstado();
        if (!antes.siguientes().contains(nuevo)) {
            throw new ErrorAgenda(HttpStatus.CONFLICT, "El pedido está " + texto(antes) + " y no puede pasar a "
                    + texto(nuevo) + ". Recarga para ver su estado actual.");
        }
        Producto p = productos.findById(pedido.getProductoId()).orElse(null);
        if (p != null && antes.tomaStock() != nuevo.tomaStock()) {
            if (nuevo.tomaStock()) {
                // Separar o entregar: sale del stock. Si el panel dice que no alcanza, mejor avisar antes de mentir.
                if (p.getStock() < pedido.getCantidad()) {
                    throw new ErrorAgenda(HttpStatus.CONFLICT, p.getStock() == 0
                            ? "El stock de " + p.getNombre() + " está en 0. Si sí lo tienes, corrige el stock en Productos."
                            : "Solo hay " + p.getStock() + " de " + p.getNombre() + " en stock y el pedido es de "
                                    + pedido.getCantidad() + ". Si sí los tienes, corrige el stock en Productos.");
                }
                p.moverStock(-pedido.getCantidad());
            } else {
                // Cancelar uno separado: vuelve al stock
                p.moverStock(pedido.getCantidad());
            }
            productos.save(p);
        }
        pedido.cambiarEstado(nuevo, reloj.instant());
        return aDtos(List.of(pedidos.save(pedido))).getFirst();
    }

    private List<PedidoPanel> aDtos(List<Pedido> lista) {
        Set<String> ids = lista.stream().map(Pedido::getProductoId).collect(Collectors.toSet());
        Map<String, Producto> porId = productos.findAllById(ids).stream()
                .collect(Collectors.toMap(Producto::getId, Function.identity()));
        Set<String> clientes = lista.isEmpty() ? Set.of()
                : new HashSet<>(reservas.celularesConCitas(lista.stream().map(Pedido::getCelular).distinct().toList()));
        return lista.stream().map(x -> {
            Producto p = porId.get(x.getProductoId());
            return new PedidoPanel(x.getCodigo(), x.getEstado(),
                    x.getEstado().siguientes().stream().sorted().toList(),
                    x.getProductoId(), x.getProducto(), p == null ? null : p.getFoto(),
                    x.getPrecio(), x.getCantidad(), x.getTotal(), x.getCliente(), x.getCelular(),
                    enLima(x.getCreado()), x.getCambiado() == null ? null : enLima(x.getCambiado()),
                    p == null ? 0 : p.getStock(), clientes.contains(x.getCelular()));
        }).toList();
    }

    private OffsetDateTime enLima(Instant t) {
        return t.atZone(reglas.zonaHoraria()).toOffsetDateTime();
    }

    private static String texto(Pedido.Estado e) {
        return switch (e) {
            case NUEVO -> "nuevo";
            case SEPARADO -> "separado";
            case ENTREGADO -> "entregado";
            case CANCELADO -> "cancelado";
        };
    }

    private String codigoLibre() {
        for (int i = 0; i < 10; i++) {
            String codigo = codigos.nuevo("PD-");
            if (!pedidos.existsByCodigo(codigo)) {
                return codigo;
            }
        }
        throw new IllegalStateException("No se pudo generar un código de pedido libre");
    }
}
