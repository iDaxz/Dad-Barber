package pe.dadbarber.agenda;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "reserva")
public class Reserva {

    public enum Estado {
        CONFIRMADA, LLEGO, COMPLETADA, NO_ASISTIO, CANCELADA;

        /** Estados que ocupan el sillón (los mismos que vigila la restricción reserva_sin_cruce). */
        public static final Set<Estado> ACTIVOS = EnumSet.of(CONFIRMADA, LLEGO);

        /**
         * A qué estados puede pasar la cita desde el panel (hoja de datos, 5):
         * Confirmada (al reservar) → Llegó → Completada, y No asistió / Cancelada por el camino.
         * Completada, No asistió y Cancelada son finales.
         */
        public Set<Estado> siguientes() {
            return switch (this) {
                case CONFIRMADA -> EnumSet.of(LLEGO, NO_ASISTIO, CANCELADA);
                case LLEGO -> EnumSet.of(COMPLETADA);
                case COMPLETADA, NO_ASISTIO, CANCELADA -> EnumSet.noneOf(Estado.class);
            };
        }
    }

    @Id
    private UUID id;
    private String codigo;
    @Column(name = "barbero_id")
    private String barberoId;
    @Column(name = "servicio_id")
    private String servicioId;
    @Column(name = "extra_id")
    private String extraId;
    private Instant inicio;
    private Instant fin;
    private BigDecimal precio;
    private String cliente;
    private String celular;
    private String correo;
    private String nota;
    @Enumerated(EnumType.STRING)
    private Estado estado;
    private Instant creado;

    protected Reserva() {
    }

    public Reserva(String codigo, Bloqueo bloqueo, BigDecimal precio, String cliente, String celular,
            String correo, String nota, Instant ahora) {
        this.id = UUID.randomUUID();
        this.codigo = codigo;
        this.barberoId = bloqueo.getBarberoId();
        this.servicioId = bloqueo.getServicioId();
        this.extraId = bloqueo.getExtraId();
        this.inicio = bloqueo.getInicio();
        this.fin = bloqueo.getFin();
        this.precio = precio;
        this.cliente = cliente;
        this.celular = celular;
        this.correo = correo;
        this.nota = nota;
        this.estado = Estado.CONFIRMADA;
        this.creado = ahora;
    }

    public UUID getId() { return id; }
    public String getCodigo() { return codigo; }
    public String getBarberoId() { return barberoId; }
    public String getServicioId() { return servicioId; }
    public String getExtraId() { return extraId; }
    public Instant getInicio() { return inicio; }
    public Instant getFin() { return fin; }
    public BigDecimal getPrecio() { return precio; }
    public String getCliente() { return cliente; }
    public String getCelular() { return celular; }
    public String getCorreo() { return correo; }
    public String getNota() { return nota; }
    public Estado getEstado() { return estado; }
    public Instant getCreado() { return creado; }

    /** Cambio de estado desde el panel; quien llama ya validó que el paso está permitido. */
    public void cambiarEstado(Estado nuevo) {
        this.estado = nuevo;
    }
}
