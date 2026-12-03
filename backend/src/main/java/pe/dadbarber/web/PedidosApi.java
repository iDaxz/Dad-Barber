package pe.dadbarber.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.dadbarber.pedidos.Pedido;
import pe.dadbarber.pedidos.Pedidos;

/** Pedido de un producto desde la web: se guarda con su código y luego el cliente lo manda por WhatsApp. */
@RestController
@RequestMapping("/api/pedidos")
public class PedidosApi {

    public record NuevoPedido(
            @NotBlank(message = "Elige un producto.") String producto,
            @Min(value = 1, message = "Pide al menos 1.")
            @Max(value = Pedidos.MAXIMO_UNIDADES, message = "Por la web puedes pedir hasta 10. Para más, escríbenos.")
            int cantidad,
            @NotBlank(message = "Escribe tu nombre para saber a quién entregarlo.")
            @Size(min = 2, max = 80, message = "Escribe tu nombre para saber a quién entregarlo.") String nombre,
            @NotBlank(message = "Escribe un celular de 9 dígitos que empiece en 9.")
            @Pattern(regexp = "^9\\d{8}$", message = "Escribe un celular de 9 dígitos que empiece en 9.") String celular) {
    }

    public record PedidoDto(String codigo, String producto, int cantidad, BigDecimal total, String cliente) {
    }

    private final Pedidos pedidos;

    public PedidosApi(Pedidos pedidos) {
        this.pedidos = pedidos;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoDto pedir(@Valid @RequestBody NuevoPedido n) {
        Pedido p = pedidos.crear(new Pedidos.Datos(n.producto(), n.cantidad(), n.nombre().trim(), n.celular()));
        return new PedidoDto(p.getCodigo(), p.getProducto(), p.getCantidad(), p.getTotal(), p.getCliente());
    }
}
