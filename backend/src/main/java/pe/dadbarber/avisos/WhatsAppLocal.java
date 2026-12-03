package pe.dadbarber.avisos;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * WhatsApp del local por CallMeBot (https://www.callmebot.com/blog/free-api-whatsapp-messages/).
 * El dueño activa su número una vez y recibe la clave. Sin teléfono o sin clave, el envío queda apagado
 * y la cita solo llega al panel.
 *
 * @param telefono número del local con código de país, sin "+" (ej. 51987654321)
 * @param apikey   clave que entrega CallMeBot
 */
@ConfigurationProperties("barberia.whatsapp")
public record WhatsAppLocal(String telefono, String apikey) {

    public boolean activo() {
        return telefono != null && !telefono.isBlank() && apikey != null && !apikey.isBlank();
    }
}
