package pe.dadbarber;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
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

@SpringBootTest(properties = {
        "barberia.panel.admin.correo=admin@dad-barber.example",
        "barberia.panel.admin.clave=clave-admin-de-prueba",
})
@ActiveProfiles("test")
class PanelClientesTest {

    private static final ZoneId LIMA = ZoneId.of("America/Lima");

    @Autowired WebApplicationContext contexto;
    @Autowired JdbcTemplate jdbc;

    MockMvc api;

    @BeforeEach
    void preparar() {
        api = MockMvcBuilders.webAppContextSetup(contexto).apply(SecurityMockMvcConfigurers.springSecurity()).build();
        jdbc.update("delete from reserva");
        LocalDate hoy = LocalDate.now(LIMA);
        // Rosa: dos visitas con Diego y una con Luis, una falta y una cita que viene
        cita("DB-RSAA2", "diego", "degradado", hoy.minusDays(40), "COMPLETADA", "Rosa P.", "911111111", null, 40);
        cita("DB-RSAA3", "luis", "corte-clasico", hoy.minusDays(20), "COMPLETADA", "Rosa P.", "911111111", null, 35);
        cita("DB-RSAA4", "diego", "degradado", hoy.minusDays(10), "COMPLETADA", "Rosa Pérez", "911111111", "rosa@example.com", 40);
        cita("DB-RSAA5", "diego", "degradado", hoy.minusDays(5), "NO_ASISTIO", "Rosa Pérez", "911111111", null, 40);
        cita("DB-RSAA6", "diego", "degradado", hoy.plusDays(3), "CONFIRMADA", "Rosa Pérez", "911111111", null, 40);
        // Mario: solo canceló una vez
        cita("DB-MARZ2", "joaquin", "perfilado-barba", hoy.minusDays(2), "CANCELADA", "Mario", "922222222", null, 27);
        // Mario también tuvo una cita que nadie marcó
        cita("DB-MARZ3", "joaquin", "perfilado-barba", hoy.minusDays(3), "CONFIRMADA", "Mario", "922222222", null, 27);
    }

    @AfterEach
    void limpiar() {
        jdbc.update("delete from reserva");
    }

    private void cita(String codigo, String barbero, String servicio, LocalDate dia, String estado, String cliente,
            String celular, String correo, int precio) {
        var inicio = dia.atTime(LocalTime.of(11, 0)).atZone(LIMA).toOffsetDateTime();
        jdbc.update("""
                insert into reserva (id, codigo, barbero_id, servicio_id, inicio, fin, precio, cliente, celular, correo, estado)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), codigo, barbero, servicio, inicio, inicio.plusMinutes(30), precio, cliente,
                celular, correo, estado);
    }

    private MockHttpSession entrar() throws Exception {
        return (MockHttpSession) api.perform(post("/api/panel/entrar").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"admin@dad-barber.example\",\"clave\":\"clave-admin-de-prueba\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    @Test
    void laListaResumeACadaClienteDesdeSusCitas() throws Exception {
        MockHttpSession s = entrar();
        api.perform(get("/api/panel/clientes").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                // Rosa va primero: tiene una cita que viene
                .andExpect(jsonPath("$[0].celular").value("911111111"))
                .andExpect(jsonPath("$[0].nombre").value("Rosa Pérez"))
                .andExpect(jsonPath("$[0].correo").value("rosa@example.com"))
                .andExpect(jsonPath("$[0].visitas").value(3))
                .andExpect(jsonPath("$[0].faltas").value(1))
                .andExpect(jsonPath("$[0].gastado").value(115))
                .andExpect(jsonPath("$[0].barberoFrecuente").value("Diego"))
                .andExpect(jsonPath("$[0].servicioFrecuente").value("Degradado"))
                .andExpect(jsonPath("$[0].proxima.codigo").value("DB-RSAA6"))
                .andExpect(jsonPath("$[1].visitas").value(0))
                .andExpect(jsonPath("$[0].sinMarcar").value(0))
                .andExpect(jsonPath("$[1].canceladas").value(1))
                .andExpect(jsonPath("$[1].sinMarcar").value(1))
                .andExpect(jsonPath("$[1].ultimaCita").isNotEmpty())
                .andExpect(jsonPath("$[1].ultimaVisita").isEmpty())
                .andExpect(jsonPath("$[1].barberoFrecuente").isEmpty());
    }

    @Test
    void laFichaTraeTodasSusCitasDeLaMasNueva() throws Exception {
        MockHttpSession s = entrar();
        api.perform(get("/api/panel/clientes/911 111 111").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumen.visitas").value(3))
                .andExpect(jsonPath("$.citas.length()").value(5))
                .andExpect(jsonPath("$.citas[0].codigo").value("DB-RSAA6"))
                .andExpect(jsonPath("$.citas[4].codigo").value("DB-RSAA2"));
        api.perform(get("/api/panel/clientes/933333333").session(s)).andExpect(status().isNotFound());
        api.perform(get("/api/panel/clientes/123").session(s)).andExpect(status().isBadRequest());
    }

    @Test
    void sinSesionNoSeVen() throws Exception {
        api.perform(get("/api/panel/clientes")).andExpect(status().isUnauthorized());
    }
}
