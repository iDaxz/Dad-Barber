package pe.dadbarber.panel;

import java.time.Clock;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Al arrancar, deja la cuenta del panel tal como dicen PANEL_ADMIN_*. */
@Component
class CuentasIniciales implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CuentasIniciales.class);

    private final CuentasPanel cuentas;
    private final UsuarioRepository usuarios;
    private final PasswordEncoder claves;
    private final Clock reloj;

    CuentasIniciales(CuentasPanel cuentas, UsuarioRepository usuarios, PasswordEncoder claves, Clock reloj) {
        this.cuentas = cuentas;
        this.usuarios = usuarios;
        this.claves = claves;
        this.reloj = reloj;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        aplicar(cuentas.admin(), Usuario.Rol.ADMIN, "Administrador");
    }

    private void aplicar(CuentasPanel.Cuenta c, Usuario.Rol rol, String nombrePorDefecto) {
        if (c == null || !c.completa()) {
            log.info("Cuenta {} del panel sin configurar (backend/.env)", rol);
            return;
        }
        String correo = c.correo().trim().toLowerCase(Locale.ROOT);
        String nombre = c.nombre() == null || c.nombre().isBlank() ? nombrePorDefecto : c.nombre().trim();
        usuarios.findByCorreo(correo).ifPresentOrElse(u -> {
            // Solo se vuelve a calcular el hash si la clave cambió
            String hash = claves.matches(c.clave(), u.getClave()) ? u.getClave() : claves.encode(c.clave());
            u.actualizar(nombre, hash, rol);
        }, () -> usuarios.save(new Usuario(correo, nombre, claves.encode(c.clave()), rol, reloj.instant())));
    }
}
