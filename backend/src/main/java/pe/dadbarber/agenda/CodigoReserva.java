package pe.dadbarber.agenda;

import java.security.SecureRandom;
import org.springframework.stereotype.Component;

/**
 * Códigos tipo DB-7K3Q9 (citas) o PD-4K7Q2 (pedidos): 5 caracteres sin 0, O, 1, I ni L para que no se
 * confundan al dictarlos.
 */
@Component
public class CodigoReserva {

    static final String ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private final SecureRandom azar = new SecureRandom();

    public String nuevo() {
        return nuevo("DB-");
    }

    public String nuevo(String prefijo) {
        StringBuilder sb = new StringBuilder(prefijo);
        for (int i = 0; i < 5; i++) {
            sb.append(ALFABETO.charAt(azar.nextInt(ALFABETO.length())));
        }
        return sb.toString();
    }
}
