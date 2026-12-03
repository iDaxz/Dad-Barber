package pe.dadbarber.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import pe.dadbarber.agenda.ErrorAgenda;
import pe.dadbarber.agenda.Reserva;
import pe.dadbarber.avisos.AvisosPanel;
import pe.dadbarber.avisos.CanalAvisos;
import pe.dadbarber.panel.IntentosEntrada;
import pe.dadbarber.panel.PanelCitas;
import pe.dadbarber.panel.Usuario;
import pe.dadbarber.panel.UsuarioRepository;

/**
 * Panel de administración (Parte 1): entrar, citas de un rango de días, cambio de estado y avisos.
 * Las reglas de acceso están en config/Seguridad: todo el panel es para ADMIN.
 */
@RestController
@RequestMapping("/api/panel")
public class PanelApi {


    public record Entrada(
            @NotBlank(message = "Escribe tu correo.") String correo,
            @NotBlank(message = "Escribe tu contraseña.") String clave) {
    }

    public record SesionDto(String nombre, String correo, Usuario.Rol rol) {
    }

    public record CambioEstado(@NotNull(message = "Elige el nuevo estado.") Reserva.Estado estado) {
    }

    private final UsuarioRepository usuarios;
    private final PasswordEncoder claves;
    private final SecurityContextRepository contextoSesion;
    private final IntentosEntrada control;
    private final PanelCitas citas;
    private final AvisosPanel avisos;
    private final CanalAvisos canal;
    /** Hash de relleno: si el correo no existe se compara igual, así la respuesta tarda lo mismo. */
    private final String hashRelleno;

    public PanelApi(UsuarioRepository usuarios, PasswordEncoder claves, SecurityContextRepository contextoSesion,
            IntentosEntrada control, PanelCitas citas, AvisosPanel avisos, CanalAvisos canal) {
        this.usuarios = usuarios;
        this.claves = claves;
        this.contextoSesion = contextoSesion;
        this.control = control;
        this.citas = citas;
        this.avisos = avisos;
        this.canal = canal;
        this.hashRelleno = claves.encode("sin-cuenta");
    }

    // ---- Sesión ----

    @PostMapping("/entrar")
    public SesionDto entrar(@Valid @RequestBody Entrada e, HttpServletRequest req, HttpServletResponse res) {
        String correo = e.correo().trim().toLowerCase(Locale.ROOT);
        if (control.bloqueado(correo)) {
            throw new ErrorAgenda(HttpStatus.TOO_MANY_REQUESTS,
                    "Hubo demasiados intentos con este correo. Espera 15 minutos y vuelve a intentarlo.");
        }
        Usuario u = usuarios.findByCorreo(correo).orElse(null);
        boolean ok = claves.matches(e.clave(), u == null ? hashRelleno : u.getClave()) && u != null;
        if (!ok) {
            control.fallo(correo);
            throw new ErrorAgenda(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos.");
        }
        control.acierto(correo);

        // Sesión nueva al entrar (evita reutilizar un id de sesión anterior)
        HttpSession anterior = req.getSession(false);
        if (anterior != null) {
            anterior.invalidate();
        }
        req.getSession(true);
        Authentication auth = UsernamePasswordAuthenticationToken.authenticated(u.getCorreo(), null,
                List.of(new SimpleGrantedAuthority("ROLE_" + u.getRol().name())));
        SecurityContext ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(auth);
        SecurityContextHolder.setContext(ctx);
        contextoSesion.saveContext(ctx, req, res);
        return aSesion(u);
    }

    /** La sesión actual; 204 sin cuerpo si no hay nadie dentro. */
    @GetMapping("/sesion")
    public ResponseEntity<SesionDto> sesion(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || auth.getAuthorities().isEmpty()
                || auth.getName() == null || "anonymousUser".equals(auth.getName())) {
            return ResponseEntity.noContent().build();
        }
        return usuarios.findByCorreo(auth.getName())
                .map(u -> ResponseEntity.ok(aSesion(u)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/salir")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void salir(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        if (s != null) {
            s.invalidate();
        }
        SecurityContextHolder.clearContext();
    }

    // ---- Citas ----

    /** Citas que empiezan entre desde y hasta (días de Lima, ambos incluidos). */
    @GetMapping("/citas")
    public List<PanelCitas.CitaPanel> citas(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return citas.entre(desde, hasta);
    }

    @PostMapping("/citas/{codigo}/estado")
    public PanelCitas.CitaPanel cambiarEstado(@PathVariable String codigo, @Valid @RequestBody CambioEstado c) {
        return citas.cambiarEstado(codigo.trim().toUpperCase(Locale.ROOT), c.estado());
    }

    // ---- Avisos ----

    @GetMapping("/avisos")
    public AvisosPanel.Bandeja avisos(@RequestParam(defaultValue = "20") int limite) {
        return avisos.bandeja(limite);
    }

    @PostMapping("/avisos/leidos")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void marcarLeidos() {
        avisos.marcarLeidos();
    }

    /** Avisos en vivo (Server-Sent Events): evento "aviso" por cada cita nueva. */
    @GetMapping(path = "/avisos/vivo", produces = "text/event-stream")
    public SseEmitter vivo(HttpServletResponse res) {
        // Sin búfer en proxies (nginx/Render) para que el aviso llegue en el momento
        res.setHeader("X-Accel-Buffering", "no");
        res.setHeader("Cache-Control", "no-cache");
        return canal.abrir();
    }

    private static SesionDto aSesion(Usuario u) {
        return new SesionDto(u.getNombre(), u.getCorreo(), u.getRol());
    }
}
