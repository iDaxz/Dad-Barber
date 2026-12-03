package pe.dadbarber.catalog;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.time.DayOfWeek;
import java.util.Set;
import java.util.TreeSet;

@Entity
@Table(name = "barbero")
public class Barbero {

    @Id
    private String id;
    private String nombre;
    @Column(name = "nombre_corto")
    private String nombreCorto;
    private String cargo;
    private String especialidad;
    private String etiqueta;
    private String foto;
    private short orden;
    private boolean activo;
    private String bio;

    /** Días que atiende, ISO 1 (lunes) … 7 (domingo). */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "barbero_dia", joinColumns = @JoinColumn(name = "barbero_id"))
    @Column(name = "dia_semana")
    private Set<Short> dias = new TreeSet<>();

    protected Barbero() {
    }

    /** Barbero nuevo desde el panel; el resto de datos llega con {@link #actualizar}. */
    public Barbero(String id, short orden) {
        this.id = id;
        this.orden = orden;
    }

    /** Cambia todo lo editable desde el panel (el id y el orden no). */
    public void actualizar(String nombre, String nombreCorto, String cargo, String especialidad, String etiqueta,
            String foto, String bio, Set<Short> dias, boolean activo) {
        this.nombre = nombre;
        this.nombreCorto = nombreCorto;
        this.cargo = cargo;
        this.especialidad = especialidad;
        this.etiqueta = etiqueta;
        this.foto = foto;
        this.bio = bio;
        this.dias.clear();
        this.dias.addAll(dias);
        this.activo = activo;
    }

    public void setOrden(short orden) { this.orden = orden; }

    public boolean atiende(DayOfWeek dia) {
        return activo && dias.contains((short) dia.getValue());
    }

    public String getId() { return id; }
    public String getNombre() { return nombre; }
    public String getNombreCorto() { return nombreCorto; }
    public String getCargo() { return cargo; }
    public String getEspecialidad() { return especialidad; }
    public String getEtiqueta() { return etiqueta; }
    public String getFoto() { return foto; }
    public short getOrden() { return orden; }
    public boolean isActivo() { return activo; }
    public String getBio() { return bio; }
    public Set<Short> getDias() { return dias; }
}
