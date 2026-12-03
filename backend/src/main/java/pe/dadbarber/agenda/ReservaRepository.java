package pe.dadbarber.agenda;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ReservaRepository extends JpaRepository<Reserva, UUID> {

    /** Citas activas de un barbero que se cruzan con [desde, hasta). */
    @Query("""
            select r from Reserva r
            where r.barberoId = :barberoId and r.estado in :estados
              and r.inicio < :hasta and r.fin > :desde
            """)
    List<Reserva> cruces(String barberoId, Instant desde, Instant hasta, Collection<Reserva.Estado> estados);

    /** Citas activas de un celular que empiezan en [desde, hasta). */
    @Query("""
            select count(r) from Reserva r
            where r.celular = :celular and r.estado in :estados
              and r.inicio >= :desde and r.inicio < :hasta
            """)
    long contarDelCelular(String celular, Instant desde, Instant hasta, Collection<Reserva.Estado> estados);

    boolean existsByCodigo(String codigo);

    /** Citas activas de todos los barberos que se cruzan con [desde, hasta): una sola consulta para la agenda. */
    @Query("""
            select r from Reserva r
            where r.estado in :estados and r.inicio < :hasta and r.fin > :desde
            """)
    List<Reserva> activasEntre(Instant desde, Instant hasta, Collection<Reserva.Estado> estados);

    Optional<Reserva> findByCodigo(String codigo);

    /** Todas las citas de un celular, de la más nueva a la más vieja (ficha del cliente). */
    List<Reserva> findByCelularOrderByInicioDesc(String celular);

    /** Citas activas que empiezan desde ahora en adelante (para avisar al ocultar un barbero o quitarle días). */
    @Query("select r from Reserva r where r.estado in :estados and r.inicio >= :desde")
    List<Reserva> activasDesde(Instant desde, Collection<Reserva.Estado> estados);

    /** Todas las citas (cualquier estado) que empiezan en [desde, hasta), por hora. Para el panel. */
    List<Reserva> findByInicioGreaterThanEqualAndInicioLessThanOrderByInicioAsc(Instant desde, Instant hasta);

    /** De estos celulares, los que tienen alguna cita (para enlazar un pedido con la ficha del cliente). */
    @Query("select distinct r.celular from Reserva r where r.celular in :celulares")
    List<String> celularesConCitas(Collection<String> celulares);

    /** Primera visita (cita completada) de cada uno de estos celulares: para saber si un cliente es nuevo. */
    @Query("""
            select r.celular, min(r.inicio) from Reserva r
            where r.estado = pe.dadbarber.agenda.Reserva.Estado.COMPLETADA and r.celular in :celulares
            group by r.celular
            """)
    List<Object[]> primeraVisita(Collection<String> celulares);
}
