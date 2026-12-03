package pe.dadbarber.config;

import java.time.ZoneId;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Reglas de la reserva (hoja de datos, sección 5), configurables en application.properties con el prefijo "barberia". */
@ConfigurationProperties("barberia")
public record ReglasBarberia(
        ZoneId zonaHoraria,
        int bloqueMinutos,
        int anticipacionMinimaMinutos,
        int anticipacionMaximaDias,
        int bloqueoMinutos,
        List<String> origenesPermitidos) {
}
