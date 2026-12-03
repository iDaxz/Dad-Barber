package pe.dadbarber.avisos;

import java.time.Instant;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import pe.dadbarber.pedidos.Pedido;

/**
 * Cuando el cliente pide un producto: aviso en el panel, guardado junto con el pedido y enviado en vivo
 * a los paneles abiertos. No pasa por CallMeBot: el mensaje al WhatsApp del local lo manda el propio cliente.
 */
@Service
public class AvisosPedido {

    private final AvisoRepository avisos;
    private final AvisosPanel panel;
    private final ApplicationEventPublisher eventos;

    public AvisosPedido(AvisoRepository avisos, AvisosPanel panel, ApplicationEventPublisher eventos) {
        this.avisos = avisos;
        this.panel = panel;
        this.eventos = eventos;
    }

    /** Llamar dentro de la transacción que guarda el pedido. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void pedidoNuevo(Pedido p, Instant ahora) {
        Aviso aviso = avisos.save(Aviso.dePedido(p.getId(), texto(p), ahora));
        eventos.publishEvent(new CanalAvisos.AvisoNuevo(panel.aDto(aviso, p)));
    }

    /** "Pedido nuevo · PD-4K7Q2 · Pomada mate 100 g × 2 · Rosa Pérez" */
    static String texto(Pedido p) {
        return "Pedido nuevo · " + p.getCodigo() + " · " + p.getProducto()
                + (p.getCantidad() > 1 ? " × " + p.getCantidad() : "") + " · " + p.getCliente();
    }
}
