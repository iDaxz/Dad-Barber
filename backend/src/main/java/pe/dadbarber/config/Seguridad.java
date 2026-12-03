package pe.dadbarber.config;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Set;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

/**
 * Seguridad del panel (/api/panel/**). La web pública sigue abierta.
 * - Sesión con cookie HttpOnly; la cuenta se valida en PanelApi ("entrar").
 * - CSRF con cookie XSRF-TOKEN legible por el frontend, que la devuelve en el encabezado X-XSRF-TOKEN.
 * - Todo el panel es solo para ADMIN (no hay cuenta de solo lectura).
 * - Los errores salen como ProblemDetail con el texto listo para mostrar.
 */
@Configuration
public class Seguridad {

    private static final Set<String> SEGUROS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

    @Bean
    PasswordEncoder claves() {
        return new BCryptPasswordEncoder(11);
    }

    @Bean
    SecurityContextRepository contextoSesion() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    SecurityFilterChain cadena(HttpSecurity http, SecurityContextRepository contextoSesion, JsonMapper json)
            throws Exception {
        RequestMatcher panelQueCambia = req -> req.getRequestURI().startsWith("/api/panel/")
                && !SEGUROS.contains(req.getMethod());

        CookieCsrfTokenRepository tokens = CookieCsrfTokenRepository.withHttpOnlyFalse();
        tokens.setCookieCustomizer(c -> c.path("/").sameSite("Lax"));

        http
                .cors(Customizer.withDefaults())
                .csrf(c -> c
                        .csrfTokenRepository(tokens)
                        // El frontend manda el valor tal cual lo leyó de la cookie
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler())
                        .requireCsrfProtectionMatcher(panelQueCambia))
                // La cookie XSRF-TOKEN se emite en cualquier lectura del panel
                .addFilterAfter(new EmitirCsrf(), BasicAuthenticationFilter.class)
                .securityContext(s -> s.securityContextRepository(contextoSesion))
                .httpBasic(b -> b.disable())
                .formLogin(f -> f.disable())
                .logout(l -> l.disable())
                .requestCache(r -> r.disable())
                .authorizeHttpRequests(a -> a
                        .dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/panel/entrar").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/panel/sesion").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/panel/salir").authenticated()
                        .requestMatchers("/api/panel/**").hasRole("ADMIN")
                        .anyRequest().permitAll())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> problema(res, json, HttpStatus.UNAUTHORIZED,
                                "Tu sesión terminó. Vuelve a entrar al panel."))
                        .accessDeniedHandler(sinPermiso(json)));
        return http.build();
    }

    private static AccessDeniedHandler sinPermiso(JsonMapper json) {
        return (req, res, ex) -> {
            Authentication a = SecurityContextHolder.getContext().getAuthentication();
            boolean conSesion = a != null && a.isAuthenticated() && !(a instanceof AnonymousAuthenticationToken);
            String texto;
            HttpStatus estado = HttpStatus.FORBIDDEN;
            if (ex instanceof CsrfException) {
                texto = "La página estuvo abierta mucho tiempo. Recárgala e inténtalo de nuevo.";
            } else if (!conSesion) {
                estado = HttpStatus.UNAUTHORIZED;
                texto = "Tu sesión terminó. Vuelve a entrar al panel.";
            } else {
                texto = "No tienes permiso para hacer esto.";
            }
            problema(res, json, estado, texto);
        };
    }

    private static void problema(HttpServletResponse res, JsonMapper json, HttpStatus estado, String texto)
            throws IOException {
        res.setStatus(estado.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        json.writeValue(res.getWriter(), ProblemDetail.forStatusAndDetail(estado, texto));
    }

    /** Lee el token CSRF en las rutas del panel para que se emita la cookie (el token es diferido). */
    private static final class EmitirCsrf extends OncePerRequestFilter {
        @Override
        protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                throws ServletException, IOException {
            if (req.getRequestURI().startsWith("/api/panel/")) {
                CsrfToken token = (CsrfToken) req.getAttribute(CsrfToken.class.getName());
                if (token != null) {
                    token.getToken();
                }
            }
            chain.doFilter(req, res);
        }
    }
}
