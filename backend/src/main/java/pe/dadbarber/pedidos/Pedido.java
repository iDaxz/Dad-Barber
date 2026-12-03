package pe.dadbarber.pedidos;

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

/** Pedido de un producto hecho desde la web; se coordina por WhatsApp con su código (PD-4K7Q2). */
@Entity
@Table(name = "pedido")
public class Pedido {

    public enum Estado {
        NUEVO, SEPARADO, ENTREGADO, CANCELADO;

        /** Nuevo → Separado → Entregado, o Cancelado por el camino. Entregado y Cancelado son finales. */
        public Set<Estado> siguientes() {
            return switch (this) {
                case NUEVO -> EnumSet.of(SEPARADO, ENTREGADO, CANCELADO);
                case SEPARADO -> EnumSet.of(ENTREGADO, CANCELADO);
                case ENTREGADO, CANCELADO -> EnumSet.noneOf(Estado.class);
            };
        }

        /** Si en este estado el producto ya salió del stock (separado en el local o entregado). */
        public boolean tomaStock() {
            return this == SEPARADO || this == ENTREGADO;
        }
    }

    @Id
    private UUID id;
    private String codigo;
    @Column(name = "producto_id")
    private String productoId;
    /** Nombre y tamaño al momento del pedido: "Pomada mate 100 g" */
    private String producto;
    /** Precio de una unidad al momento del pedido */
    private BigDecimal precio;
    private short cantidad;
    private String cliente;
    private String celular;
    @Enumerated(EnumType.STRING)
    private Estado estado;
    private Instant creado;
    private Instant cambiado;

    protected Pedido() {
    }

    public Pedido(String codigo, String productoId, String producto, BigDecimal precio, int cantidad,
            String cliente, String celular, Instant ahora) {
        this.id = UUID.randomUUID();
        this.codigo = codigo;
        this.productoId = productoId;
        this.producto = producto;
        this.precio = precio;
        this.cantidad = (short) cantidad;
        this.cliente = cliente;
        this.celular = celular;
        this.estado = Estado.NUEVO;
        this.creado = ahora;
    }

    public UUID getId() { return id; }
    public String getCodigo() { return codigo; }
    public String getProductoId() { return productoId; }
    public String getProducto() { return producto; }
    public BigDecimal getPrecio() { return precio; }
    public int getCantidad() { return cantidad; }
    public String getCliente() { return cliente; }
    public String getCelular() { return celular; }
    public Estado getEstado() { return estado; }
    public Instant getCreado() { return creado; }
    public Instant getCambiado() { return cambiado; }

    public BigDecimal getTotal() {
        return precio.multiply(BigDecimal.valueOf(cantidad));
    }

    /** Quien llama ya validó que el paso está permitido y movió el stock. */
    void cambiarEstado(Estado nuevo, Instant ahora) {
        this.estado = nuevo;
        this.cambiado = ahora;
    }
}
