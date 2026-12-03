package pe.dadbarber.config;

import java.time.Clock;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;
import pe.dadbarber.avisos.WhatsAppLocal;
import pe.dadbarber.panel.CuentasPanel;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@EnableAsync
@EnableScheduling
@EnableConfigurationProperties({ReglasBarberia.class, WhatsAppLocal.class, CuentasPanel.class})
public class WebConfig implements WebMvcConfigurer {

    private final ReglasBarberia reglas;

    public WebConfig(ReglasBarberia reglas) {
        this.reglas = reglas;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(reglas.origenesPermitidos().toArray(String[]::new))
                .allowedMethods("GET", "POST", "DELETE")
                // El panel usa la cookie de sesión
                .allowCredentials(true);
    }

    /** Reloj único de la aplicación (UTC); las fechas del negocio se convierten a America/Lima. */
    @Bean
    Clock reloj() {
        return Clock.systemUTC();
    }
}
