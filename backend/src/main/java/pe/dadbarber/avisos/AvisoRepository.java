package pe.dadbarber.avisos;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AvisoRepository extends JpaRepository<Aviso, UUID> {

    Optional<Aviso> findByReservaId(UUID reservaId);

    List<Aviso> findAllByOrderByCreadoDesc(Pageable pagina);

    long countByLeidoIsNull();

    @Modifying
    @Query("update Aviso a set a.leido = :ahora where a.leido is null")
    int marcarLeidos(Instant ahora);
}
