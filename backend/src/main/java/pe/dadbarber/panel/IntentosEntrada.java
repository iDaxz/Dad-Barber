package pe.dadbarber.panel;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * Freno contra quien prueba contraseñas: 5 intentos fallidos seguidos con el mismo correo
 * bloquean la entrada con ese correo por 15 minutos. Vive en memoria (una sola instancia de la API).
 */
@Component
public class IntentosEntrada {

    static final int MAXIMO = 5;
    static final Duration ESPERA = Duration.ofMinutes(15);

    private record Registro(int fallos, Instant hasta) {
    }

    private final Map<String, Registro> registros = new ConcurrentHashMap<>();
    private final Clock reloj;

    public IntentosEntrada(Clock reloj) {
        this.reloj = reloj;
    }

    public boolean bloqueado(String correo) {
        Registro r = registros.get(correo);
        if (r == null || r.hasta() == null) {
            return false;
        }
        if (reloj.instant().isAfter(r.hasta())) {
            registros.remove(correo);
            return false;
        }
        return true;
    }

    public void fallo(String correo) {
        registros.compute(correo, (k, r) -> {
            int fallos = (r == null ? 0 : r.fallos()) + 1;
            return new Registro(fallos, fallos >= MAXIMO ? reloj.instant().plus(ESPERA) : null);
        });
    }

    public void acierto(String correo) {
        registros.remove(correo);
    }
}
