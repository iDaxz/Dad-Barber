package pe.dadbarber;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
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
class PanelBarberosTest {

    private static final String NUEVO = """
            {"nombre":"Mateo Prueba","nombreCorto":"Mateo","cargo":"Barbero","etiqueta":"Diseños",
             "especialidad":"Líneas y diseños a navaja","bio":"  Primer   párrafo.\\r\\n\\r\\n\\r\\nSegundo\\npárrafo.  ",
             "dias":[6,2,2],"foto":"/img/barbero-diego.webp","activo":true}""";

    @Autowired WebApplicationContext contexto;
    @Autowired JdbcTemplate jdbc;

    MockMvc api;
    Map<String, Object> luis;

    @BeforeEach
    void preparar() {
        api = MockMvcBuilders.webAppContextSetup(contexto).apply(SecurityMockMvcConfigurers.springSecurity()).build();
        luis = jdbc.queryForMap("select nombre, bio, activo from barbero where id = 'luis'");
    }

    /** La base de prueba se comparte entre clases: se deja como estaba. */
    @AfterEach
    void limpiar() {
        jdbc.update("delete from foto_subida");
        jdbc.update("delete from barbero_dia where barbero_id like 'mateo-prueba%'");
        jdbc.update("delete from barbero where id like 'mateo-prueba%'");
        jdbc.update("update barbero set nombre = ?, bio = ?, activo = ? where id = 'luis'",
                luis.get("nombre"), luis.get("bio"), luis.get("activo"));
        jdbc.update("delete from barbero_dia where barbero_id = 'luis'");
        for (int d = 2; d <= 6; d++) {
            jdbc.update("insert into barbero_dia (barbero_id, dia_semana) values ('luis', ?)", d);
        }
        String[] b = {"ernesto", "diego", "luis", "joaquin"};
        for (int i = 0; i < b.length; i++) {
            jdbc.update("update barbero set orden = ? where id = ?", i + 1, b[i]);
        }
    }

    private MockHttpSession entrar() throws Exception {
        return (MockHttpSession) api.perform(post("/api/panel/entrar").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"admin@dad-barber.example\",\"clave\":\"clave-admin-de-prueba\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    @Test
    void elAdminAgregaUnBarberoYLaWebLoMuestra() throws Exception {
        MockHttpSession s = entrar();
        api.perform(post("/api/panel/barberos").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(NUEVO))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("mateo-prueba"))
                .andExpect(jsonPath("$.orden").value(5))
                .andExpect(jsonPath("$.dias.length()").value(2))
                .andExpect(jsonPath("$.bio").value("Primer párrafo.\n\nSegundo párrafo."));
        api.perform(get("/api/barberos/mateo-prueba"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bio.length()").value(2))
                .andExpect(jsonPath("$.dias[0]").value(2));
    }

    @Test
    void ocultarUnBarberoLoSacaDeLaWebYDeReservar() throws Exception {
        MockHttpSession s = entrar();
        api.perform(put("/api/panel/barberos/luis").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Luis Arévalo","nombreCorto":"Luis","cargo":"Barbero","etiqueta":"Tijera",
                                 "especialidad":"Tijera","bio":"","dias":[],"foto":"/img/barbero-luis.webp","activo":false}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo").value(false));
        api.perform(get("/api/barberos")).andExpect(jsonPath("$[?(@.id == 'luis')]").isEmpty());
        api.perform(get("/api/barberos/luis")).andExpect(status().isNotFound());
        api.perform(get("/api/panel/barberos").session(s))
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[?(@.id == 'luis')].activo").value(false));
    }

    @Test
    void losDatosMalosSeMarcanPorCampo() throws Exception {
        MockHttpSession s = entrar();
        api.perform(post("/api/panel/barberos").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(NUEVO.replace("\"nombreCorto\":\"Mateo\"", "\"nombreCorto\":\"\"")
                                .replace("/img/barbero-diego.webp", "https://otro-sitio.example/a.jpg")
                                .replace("[6,2,2]", "[8]")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nombreCorto").value("Escribe cómo le dicen (sale en Reservar)."))
                .andExpect(jsonPath("$.campos.foto").value("Sube una foto o elige una de la lista."));
        api.perform(post("/api/panel/barberos").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(NUEVO.replace("[6,2,2]", "[]")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.dias").value("Marca al menos un día, o apaga «Mostrar en la web»."));
    }

    @Test
    void elOrdenNuevoSeVeEnLaWeb() throws Exception {
        MockHttpSession s = entrar();
        api.perform(put("/api/panel/barberos/orden").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\":[\"diego\",\"ernesto\",\"luis\",\"joaquin\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("diego"));
        api.perform(get("/api/barberos")).andExpect(jsonPath("$[0].id").value("diego"));
        api.perform(put("/api/panel/barberos/orden").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[\"diego\"]}"))
                .andExpect(status().isConflict());
    }

    @Test
    void sinSesionNoSeVe() throws Exception {
        api.perform(get("/api/panel/barberos")).andExpect(status().isUnauthorized());
        api.perform(post("/api/panel/fotos").with(csrf()).contentType("image/webp").content(webp()))
                .andExpect(status().isUnauthorized());
    }

    /** Lo justo para que la firma sea WebP. */
    private static byte[] webp() {
        byte[] b = new byte[64];
        System.arraycopy("RIFF".getBytes(), 0, b, 0, 4);
        System.arraycopy("WEBPVP8 ".getBytes(), 0, b, 8, 8);
        return b;
    }

    @Test
    void laFotoSubidaSeVeEnLaWebYSirveParaElBarbero() throws Exception {
        MockHttpSession s = entrar();
        String url = com.jayway.jsonpath.JsonPath.read(api.perform(post("/api/panel/fotos").session(s).with(csrf())
                                .contentType("image/webp").content(webp()))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString(), "$.url");
        api.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().contentType("image/webp"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
                        .string("Cache-Control", org.hamcrest.Matchers.containsString("immutable")));
        api.perform(post("/api/panel/barberos").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(NUEVO.replace("/img/barbero-diego.webp", url)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.foto").value(url))
                .andExpect(jsonPath("$.citasHoy").value(0));
        // Un archivo que no es foto, aunque diga serlo
        api.perform(post("/api/panel/fotos").session(s).with(csrf())
                        .contentType("image/jpeg").content("<script>no</script>".getBytes()))
                .andExpect(status().isUnsupportedMediaType());
    }
}
