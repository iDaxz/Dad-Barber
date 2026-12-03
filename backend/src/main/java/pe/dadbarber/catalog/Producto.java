package pe.dadbarber.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "producto")
public class Producto {

    @Id
    private String id;
    private String nombre;
    private String categoria;
    @Column(name = "tamano")
    private String tamano;
    private BigDecimal precio;
    private String detalle;
    private int stock;
    private String foto;
    private short orden;
    private boolean activo;
    private String lema;
    @Column(name = "modo_uso")
    private String modoUso;
    private String beneficios;
    private String composicion;

    protected Producto() {
    }

    public Producto(String id, short orden) {
        this.id = id;
        this.orden = orden;
    }

    /** Cambia todo lo editable desde el panel (el id y el orden no). beneficios va separado por " · ". */
    public void actualizar(String nombre, String categoria, String tamano, BigDecimal precio, String detalle,
            int stock, String foto, boolean activo, String lema, String modoUso, String beneficios,
            String composicion) {
        this.nombre = nombre;
        this.categoria = categoria;
        this.tamano = tamano;
        this.precio = precio;
        this.detalle = detalle;
        this.stock = stock;
        this.foto = foto;
        this.activo = activo;
        this.lema = lema;
        this.modoUso = modoUso;
        this.beneficios = beneficios;
        this.composicion = composicion;
    }

    public void setOrden(short orden) { this.orden = orden; }

    /** Separar o entregar un pedido (negativo) o devolverlo al cancelar (positivo). Nunca baja de 0. */
    public void moverStock(int cantidad) {
        this.stock = Math.max(0, this.stock + cantidad);
    }

    public String getId() { return id; }
    public String getNombre() { return nombre; }
    public String getCategoria() { return categoria; }
    public String getTamano() { return tamano; }
    public BigDecimal getPrecio() { return precio; }
    public String getDetalle() { return detalle; }
    public int getStock() { return stock; }
    public String getFoto() { return foto; }
    public short getOrden() { return orden; }
    public boolean isActivo() { return activo; }
    public String getLema() { return lema; }
    public String getModoUso() { return modoUso; }
    public String getBeneficios() { return beneficios; }
    public String getComposicion() { return composicion; }
}
