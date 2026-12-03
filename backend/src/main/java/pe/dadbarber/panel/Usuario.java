package pe.dadbarber.panel;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Cuenta del panel. La clave es un hash BCrypt. */
@Entity
@Table(name = "usuario")
public class Usuario {

    /** ADMIN: todo el panel (por ahora es el único rol). */
    public enum Rol { ADMIN }

    @Id
    private UUID id;
    private String correo;
    private String nombre;
    private String clave;
    @Enumerated(EnumType.STRING)
    private Rol rol;
    private Instant creado;

    protected Usuario() {
    }

    public Usuario(String correo, String nombre, String claveHash, Rol rol, Instant ahora) {
        this.id = UUID.randomUUID();
        this.correo = correo;
        this.nombre = nombre;
        this.clave = claveHash;
        this.rol = rol;
        this.creado = ahora;
    }

    public UUID getId() { return id; }
    public String getCorreo() { return correo; }
    public String getNombre() { return nombre; }
    public String getClave() { return clave; }
    public Rol getRol() { return rol; }

    void actualizar(String nombre, String claveHash, Rol rol) {
        this.nombre = nombre;
        this.clave = claveHash;
        this.rol = rol;
    }
}
