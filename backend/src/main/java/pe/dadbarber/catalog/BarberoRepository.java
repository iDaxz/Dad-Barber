package pe.dadbarber.catalog;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface BarberoRepository extends JpaRepository<Barbero, String> {

    List<Barbero> findByActivoTrueOrderByOrden();

    /** Barberos activos con sus días en una sola consulta (evita una consulta extra por barbero). */
    @Query("select distinct b from Barbero b left join fetch b.dias where b.activo = true order by b.orden")
    List<Barbero> activosConDias();

    /** Todos (también los ocultos) con sus días, para el panel. */
    @Query("select distinct b from Barbero b left join fetch b.dias order by b.orden")
    List<Barbero> todosConDias();

    /** Bloquea la fila del barbero hasta el fin de la transacción: serializa bloqueos y reservas por barbero. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Barbero b where b.id = :id")
    Optional<Barbero> bloquear(String id);
}
