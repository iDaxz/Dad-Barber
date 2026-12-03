package pe.dadbarber.panel;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Cuenta del panel que se crea (o se actualiza) al arrancar, desde backend/.env.
 * Con correo o clave vacíos no se crea.
 */
@ConfigurationProperties("barberia.panel")
public record CuentasPanel(Cuenta admin) {

    public record Cuenta(String correo, String clave, String nombre) {

        boolean completa() {
            return correo != null && !correo.isBlank() && clave != null && !clave.isBlank();
        }
    }
}
