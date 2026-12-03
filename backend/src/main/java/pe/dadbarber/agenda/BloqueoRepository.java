package pe.dadbarber.agenda;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface BloqueoRepository extends JpaRepository<Bloqueo, UUID> {

    /** Bloqueos vigentes de un barbero que se cruzan con [desde, hasta). */
    @Query("""
            select b from Bloqueo b
            where b.barberoId = :barberoId and b.expira > :ahora
              and b.inicio < :hasta and b.fin > :desde
            """)
    List<Bloqueo> cruces(String barberoId, Instant desde, Instant hasta, Instant ahora);

    /** Bloqueos vigentes de todos los barberos que se cruzan con [desde, hasta). */
    @Query("""
            select b from Bloqueo b
            where b.expira > :ahora and b.inicio < :hasta and b.fin > :desde
            """)
    List<Bloqueo> vigentesEntre(Instant desde, Instant hasta, Instant ahora);

    @Modifying
    @Query("delete from Bloqueo b where b.expira <= :ahora")
    int borrarVencidos(Instant ahora);
}
