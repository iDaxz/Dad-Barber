package pe.dadbarber.avisos;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * Aviso del panel: "Cita nueva · DB-7K3Q9 · Corte y barba con Diego · sáb 14, 16:30" o
 * "Pedido nuevo · PD-4K7Q2 · Pomada mate 100 g × 2 · Rosa". Viene de una cita o de un pedido, nunca de ambos.
 */
@Entity
@Table(name = "aviso")
public class Aviso {

    public enum Tipo { CITA_NUEVA, PEDIDO_NUEVO }

    /** Si el aviso llegó al WhatsApp del local. */
    public enum WhatsApp { PENDIENTE, ENVIADO, FALLO, DESACTIVADO }

    @Id
    private UUID id;
    @Enumerated(EnumType.STRING)
    private Tipo tipo;
    @Column(name = "reserva_id")
    private UUID reservaId;
    @Column(name = "pedido_id")
    private UUID pedidoId;
    private String texto;
    private Instant creado;
    private Instant leido;
    @Enumerated(EnumType.STRING)
    private WhatsApp whatsapp;

    protected Aviso() {
    }

    private Aviso(Tipo tipo, UUID reservaId, UUID pedidoId, String texto, WhatsApp whatsapp, Instant ahora) {
        this.id = UUID.randomUUID();
        this.tipo = tipo;
        this.reservaId = reservaId;
        this.pedidoId = pedidoId;
        this.texto = texto;
        this.whatsapp = whatsapp;
        this.creado = ahora;
    }

    public static Aviso deCita(UUID reservaId, String texto, WhatsApp whatsapp, Instant ahora) {
        return new Aviso(Tipo.CITA_NUEVA, reservaId, null, texto, whatsapp, ahora);
    }

    /** El cliente manda el pedido por WhatsApp él mismo: el aviso no pasa por CallMeBot. */
    public static Aviso dePedido(UUID pedidoId, String texto, Instant ahora) {
        return new Aviso(Tipo.PEDIDO_NUEVO, null, pedidoId, texto, WhatsApp.DESACTIVADO, ahora);
    }

    public UUID getId() { return id; }
    public Tipo getTipo() { return tipo; }
    public UUID getReservaId() { return reservaId; }
    public UUID getPedidoId() { return pedidoId; }
    public String getTexto() { return texto; }
    public Instant getCreado() { return creado; }
    public Instant getLeido() { return leido; }
    public WhatsApp getWhatsapp() { return whatsapp; }

    public void marcarWhatsapp(WhatsApp estado) {
        this.whatsapp = estado;
    }
}
