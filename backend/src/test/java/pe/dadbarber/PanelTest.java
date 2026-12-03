package pe.dadbarber;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import pe.dadbarber.agenda.Bloqueo;
import pe.dadbarber.agenda.Reserva;
import pe.dadbarber.agenda.Reservas;

@SpringBootTest(properties = {
        "barberia.panel.admin.correo=admin@dad-barber.example",
        "barberia.panel.admin.clave=clave-admin-de-prueba",
})
@ActiveProfiles("test")
class PanelTest {

    private static final ZoneId LIMA = ZoneId.of("America/Lima");

    @Autowired WebApplicationContext contexto;
    @Autowired Reservas reservas;
    @Autowired JdbcTemplate jdbc;

    MockMvc api;
    LocalDate martes;

    @BeforeEach
    void preparar() {
        api = MockMvcBuilders.webAppContextSetup(contexto).apply(SecurityMockMvcConfigurers.springSecurity()).build();
        jdbc.update("delete from reserva");
        jdbc.update("delete from bloqueo");
        martes = LocalDate.now(LIMA).plusDays(2).with(TemporalAdjusters.nextOrSame(DayOfWeek.TUESDAY));
    }

    private Reserva cita(String hora, String celular) {
        Bloqueo b = reservas.apartar("corte-clasico", null, "diego", martes.atTime(LocalTime.parse(hora)));
        return reservas.confirmar(b.getToken(), new Reservas.Datos("Carlos Rojas", celular, null, "Sin apuro"));
    }

    private MockHttpSession entrar(String correo, String clave) throws Exception {
        return (MockHttpSession) api.perform(post("/api/panel/entrar").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"" + correo + "\",\"clave\":\"" + clave + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    private String rango() {
        return "?desde=" + martes + "&hasta=" + martes;
    }

    @Test
    void sinSesionNoSeVeNada() throws Exception {
        api.perform(get("/api/panel/sesion")).andExpect(status().isNoContent());
        api.perform(get("/api/panel/citas" + rango()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Tu sesión terminó. Vuelve a entrar al panel."));
        api.perform(get("/api/panel/avisos")).andExpect(status().isUnauthorized());
        // La web pública sigue abierta
        api.perform(get("/api/servicios")).andExpect(status().isOk());
    }

    @Test
    void entrarPideCorreoYClaveCorrectosYTokenCsrf() throws Exception {
        api.perform(post("/api/panel/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"admin@dad-barber.example\",\"clave\":\"otra\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Correo o contraseña incorrectos."));
        api.perform(post("/api/panel/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"nadie@dad-barber.example\",\"clave\":\"x\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Correo o contraseña incorrectos."));
        // Sin el token CSRF no se entra aunque la clave sea buena
        api.perform(post("/api/panel/entrar").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"admin@dad-barber.example\",\"clave\":\"clave-admin-de-prueba\"}"))
                .andExpect(status().isForbidden());
        // El correo no distingue mayúsculas
        MockHttpSession s = entrar("Admin@Dad-Barber.example", "clave-admin-de-prueba");
        api.perform(get("/api/panel/sesion").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rol").value("ADMIN"));
    }

    @Test
    void elAdminVeLasCitasYCambiaSuEstadoPasoAPaso() throws Exception {
        Reserva r = cita("10:00", "911111111");
        MockHttpSession s = entrar("admin@dad-barber.example", "clave-admin-de-prueba");

        api.perform(get("/api/panel/citas" + rango()).session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].codigo").value(r.getCodigo()))
                .andExpect(jsonPath("$[0].barbero").value("Diego Quispe"))
                .andExpect(jsonPath("$[0].servicio").value("Corte clásico"))
                .andExpect(jsonPath("$[0].celular").value("911111111"))
                .andExpect(jsonPath("$[0].nota").value("Sin apuro"))
                .andExpect(jsonPath("$[0].estado").value("CONFIRMADA"))
                .andExpect(jsonPath("$[0].inicio").value(org.hamcrest.Matchers.startsWith(martes + "T10:00:00-05:00")));

        // De confirmada no se salta a completada: primero tiene que llegar
        api.perform(post("/api/panel/citas/" + r.getCodigo() + "/estado").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"COMPLETADA\"}"))
                .andExpect(status().isConflict());
        api.perform(post("/api/panel/citas/" + r.getCodigo() + "/estado").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"LLEGO\"}"))
                .andExpect(jsonPath("$.estado").value("LLEGO"))
                .andExpect(jsonPath("$.siguientes[0]").value("COMPLETADA"));
        api.perform(post("/api/panel/citas/DB-ZZZZZ/estado").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"LLEGO\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void cadaCitaNuevaDejaUnAvisoSinLeer() throws Exception {
        Reserva r = cita("12:00", "933333333");
        MockHttpSession s = entrar("admin@dad-barber.example", "clave-admin-de-prueba");

        api.perform(get("/api/panel/avisos").session(s))
                .andExpect(jsonPath("$.sinLeer").value(1))
                .andExpect(jsonPath("$.avisos[0].codigo").value(r.getCodigo()))
                .andExpect(jsonPath("$.avisos[0].fecha").value(martes.toString()))
                .andExpect(jsonPath("$.avisos[0].leido").value(false))
                .andExpect(jsonPath("$.avisos[0].whatsapp").value("DESACTIVADO"));
        api.perform(post("/api/panel/avisos/leidos").session(s).with(csrf())).andExpect(status().isNoContent());
        api.perform(get("/api/panel/avisos").session(s))
                .andExpect(jsonPath("$.sinLeer").value(0))
                .andExpect(jsonPath("$.avisos[0].leido").value(true));
    }

    @Test
    void cincoIntentosFallidosFrenanLaEntrada() throws Exception {
        String cuerpo = "{\"correo\":\"intruso@dad-barber.example\",\"clave\":\"x\"}";
        for (int i = 0; i < 5; i++) {
            api.perform(post("/api/panel/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                    .andExpect(status().isUnauthorized());
        }
        api.perform(post("/api/panel/entrar").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void elRangoDeFechasTieneLimite() throws Exception {
        MockHttpSession s = entrar("admin@dad-barber.example", "clave-admin-de-prueba");
        api.perform(get("/api/panel/citas?desde=" + martes + "&hasta=" + martes.plusDays(60)).session(s))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Elige un rango de hasta 6 semanas."));
    }
}
