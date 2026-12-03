package pe.dadbarber.catalog;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServicioRepository extends JpaRepository<Servicio, String> {

    List<Servicio> findByActivoTrueOrderByOrden();

    List<Servicio> findAllByOrderByOrden();
}
