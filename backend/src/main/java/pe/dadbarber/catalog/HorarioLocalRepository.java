package pe.dadbarber.catalog;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HorarioLocalRepository extends JpaRepository<HorarioLocal, Short> {

    List<HorarioLocal> findAllByOrderByDiaSemana();
}
