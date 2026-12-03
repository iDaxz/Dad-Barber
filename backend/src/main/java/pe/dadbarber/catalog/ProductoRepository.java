package pe.dadbarber.catalog;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductoRepository extends JpaRepository<Producto, String> {

    List<Producto> findByActivoTrueOrderByOrden();

    List<Producto> findAllByOrderByOrden();
}
