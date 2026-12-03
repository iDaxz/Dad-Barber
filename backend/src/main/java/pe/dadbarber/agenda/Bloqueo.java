package pe.dadbarber.agenda;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Hora apartada por 5 minutos mientras el cliente completa sus datos. */
@Entity
@Table(name = "bloqueo")
public class Bloqueo {

    @Id
    private UUID token;
    @Column(name = "barbero_id")
    private String barberoId;
    @Column(name = "servicio_id")
    private String servicioId;
    @Column(name = "extra_id")
    private String extraId;
    private Instant inicio;
    private Instant fin;
    private Instant expira;
    private Instant creado;

    protected Bloqueo() {
    }

    public Bloqueo(String barberoId, String servicioId, String extraId, Instant inicio, Instant fin, Instant ahora, Instant expira) {
        this.token = UUID.randomUUID();
        this.barberoId = barberoId;
        this.servicioId = servicioId;
        this.extraId = extraId;
        this.inicio = inicio;
        this.fin = fin;
        this.creado = ahora;
        this.expira = expira;
    }

    public boolean vigente(Instant ahora) {
        return expira.isAfter(ahora);
    }

    public UUID getToken() { return token; }
    public String getBarberoId() { return barberoId; }
    public String getServicioId() { return servicioId; }
    public String getExtraId() { return extraId; }
    public Instant getInicio() { return inicio; }
    public Instant getFin() { return fin; }
    public Instant getExpira() { return expira; }
}
