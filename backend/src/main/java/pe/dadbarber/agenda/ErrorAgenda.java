package pe.dadbarber.agenda;

import java.util.Map;
import org.springframework.http.HttpStatus;

/** Error de negocio con el estado HTTP y el mensaje que ve el cliente (microtextos de la hoja de datos). */
public class ErrorAgenda extends RuntimeException {

    private final HttpStatus estado;
    /** Errores por campo de formulario (puede ir vacío). */
    private final Map<String, String> campos;

    public ErrorAgenda(HttpStatus estado, String mensaje) {
        this(estado, mensaje, Map.of());
    }

    public ErrorAgenda(HttpStatus estado, String mensaje, Map<String, String> campos) {
        super(mensaje);
        this.estado = estado;
        this.campos = campos;
    }

    public HttpStatus getEstado() {
        return estado;
    }

    public Map<String, String> getCampos() {
        return campos;
    }

    static ErrorAgenda noEncontrado(String mensaje) {
        return new ErrorAgenda(HttpStatus.NOT_FOUND, mensaje);
    }

    static ErrorAgenda invalido(String mensaje) {
        return new ErrorAgenda(HttpStatus.BAD_REQUEST, mensaje);
    }

    static ErrorAgenda conflicto(String mensaje) {
        return new ErrorAgenda(HttpStatus.CONFLICT, mensaje);
    }
}
