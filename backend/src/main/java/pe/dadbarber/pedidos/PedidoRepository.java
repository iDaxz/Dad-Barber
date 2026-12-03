package pe.dadbarber.pedidos;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PedidoRepository extends JpaRepository<Pedido, UUID> {

    boolean existsByCodigo(String codigo);

    Optional<Pedido> findByCodigo(String codigo);

    long countByCelularAndEstado(String celular, Pedido.Estado estado);

    /** Para el panel: los que están en curso (de cualquier fecha) y los cerrados desde una fecha. */
    @Query("""
            select p from Pedido p
            where p.estado in (pe.dadbarber.pedidos.Pedido.Estado.NUEVO, pe.dadbarber.pedidos.Pedido.Estado.SEPARADO)
               or p.creado >= :desde
            order by p.creado desc
            """)
    List<Pedido> paraElPanel(Instant desde);

    List<Pedido> findByCelularOrderByCreadoDesc(String celular);

    /** Pedidos en un estado cuyo último cambio cayó en [desde, hasta): los entregados de un período. */
    List<Pedido> findByEstadoAndCambiadoGreaterThanEqualAndCambiadoLessThan(Pedido.Estado estado, Instant desde,
            Instant hasta);
}
