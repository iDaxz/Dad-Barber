package pe.dadbarber.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Locale;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.dadbarber.pedidos.Pedido;
import pe.dadbarber.pedidos.Pedidos;

/** Panel (Parte 2): pedidos de productos y su avance (solo ADMIN, ver config/Seguridad). */
@RestController
@RequestMapping("/api/panel")
public class PanelPedidosApi {

    public record CambioEstado(@NotNull(message = "Elige el nuevo estado.") Pedido.Estado estado) {
    }

    private final Pedidos pedidos;

    public PanelPedidosApi(Pedidos pedidos) {
        this.pedidos = pedidos;
    }

    @GetMapping("/pedidos")
    public List<Pedidos.PedidoPanel> pedidos() {
        return pedidos.paraElPanel();
    }

    @PostMapping("/pedidos/{codigo}/estado")
    public Pedidos.PedidoPanel cambiarEstado(@PathVariable String codigo, @Valid @RequestBody CambioEstado c) {
        return pedidos.cambiarEstado(codigo.trim().toUpperCase(Locale.ROOT), c.estado());
    }

    /** Pedidos de un cliente, para su ficha en Clientes. */
    @GetMapping("/clientes/{celular}/pedidos")
    public List<Pedidos.PedidoPanel> delCliente(@PathVariable String celular) {
        return pedidos.delCelular(celular.replaceAll("\\D", ""));
    }
}
