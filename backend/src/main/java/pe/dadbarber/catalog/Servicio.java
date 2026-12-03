package pe.dadbarber.catalog;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "servicio")
public class Servicio {

    @Id
    private String id;
    private String nombre;
    private short minutos;
    private BigDecimal precio;
    private String detalle;
    /** Solo se reserva junto a otro servicio (lavado y masaje). */
    private boolean complemento;
    private String foto;
    private short orden;
    private boolean activo;

    protected Servicio() {
    }

    public Servicio(String id, short orden) {
        this.id = id;
        this.orden = orden;
    }

    /** Cambia todo lo editable desde el panel (el id y el orden no). */
    public void actualizar(String nombre, short minutos, BigDecimal precio, String detalle, boolean complemento,
            String foto, boolean activo) {
        this.nombre = nombre;
        this.minutos = minutos;
        this.precio = precio;
        this.detalle = detalle;
        this.complemento = complemento;
        this.foto = foto;
        this.activo = activo;
    }

    public void setOrden(short orden) { this.orden = orden; }

    public String getId() { return id; }
    public String getNombre() { return nombre; }
    public short getMinutos() { return minutos; }
    public BigDecimal getPrecio() { return precio; }
    public String getDetalle() { return detalle; }
    public boolean isComplemento() { return complemento; }
    public String getFoto() { return foto; }
    public short getOrden() { return orden; }
    public boolean isActivo() { return activo; }
}
