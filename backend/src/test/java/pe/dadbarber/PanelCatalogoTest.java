package pe.dadbarber;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class PanelCatalogoTest {

    private static final String SERVICIO = """
            {"nombre":"Corte con diseño","minutos":40,"precio":45,"detalle":"Líneas a navaja.",
             "complemento":false,"foto":"","activo":true}""";

    @Autowired WebApplicationContext contexto;
    @Autowired JdbcTemplate jdbc;

    MockMvc api;

    @BeforeEach
    void preparar() {
        api = MockMvcBuilders.webAppContextSetup(contexto).apply(SecurityMockMvcConfigurers.springSecurity()).build();
    }

    /** La base de prueba se comparte entre clases: se deja como estaba. */
    @AfterEach
    void limpiar() {
        jdbc.update("delete from servicio where id like 'corte-con-diseno%'");
        jdbc.update("delete from producto where id = 'cera-de-prueba'");
        jdbc.update("update servicio set precio = 35, activo = true where id = 'corte-clasico'");
        String[] s = {"corte-clasico", "degradado", "corte-y-barba", "perfilado-barba", "afeitado-navaja",
                "corte-infantil", "lavado-masaje"};
        for (int i = 0; i < s.length; i++) {
            jdbc.update("update servicio set orden = ? where id = ?", i + 1, s[i]);
        }
    }

    private MockHttpSession entrar(String quien) throws Exception {
        return (MockHttpSession) api.perform(post("/api/panel/entrar").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"" + quien + "@dad-barber.example\",\"clave\":\"clave-" + quien
                                + "-de-prueba\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    @Test
    void elAdminAgregaUnServicioYLaWebLoMuestra() throws Exception {
        MockHttpSession s = entrar("admin");
        api.perform(post("/api/panel/servicios").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(SERVICIO))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("corte-con-diseno"))
                .andExpect(jsonPath("$.orden").value(8))
                .andExpect(jsonPath("$.foto").isEmpty());
        // Mismo nombre: id distinto
        api.perform(post("/api/panel/servicios").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(SERVICIO))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("corte-con-diseno-2"));
        api.perform(get("/api/servicios"))
                .andExpect(jsonPath("$[?(@.id == 'corte-con-diseno')].precio").value(45.0));
    }

    @Test
    void ocultarUnServicioLoSacaDeLaWebPeroNoDelPanel() throws Exception {
        MockHttpSession s = entrar("admin");
        api.perform(put("/api/panel/servicios/corte-clasico").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Corte clásico","minutos":30,"precio":38,"detalle":"Tijera y máquina.",
                                 "complemento":false,"foto":"/img/servicio-corte.webp","activo":false}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.precio").value(38))
                .andExpect(jsonPath("$.activo").value(false));
        api.perform(get("/api/servicios"))
                .andExpect(jsonPath("$[?(@.id == 'corte-clasico')]").isEmpty());
        api.perform(get("/api/panel/servicios").session(s))
                .andExpect(jsonPath("$[?(@.id == 'corte-clasico')].activo").value(false));
    }

    @Test
    void losDatosMalosSeMarcanPorCampo() throws Exception {
        MockHttpSession s = entrar("admin");
        api.perform(post("/api/panel/servicios").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"","minutos":30,"precio":-1,"detalle":"x",
                                 "complemento":false,"foto":"https://otro-sitio.example/a.jpg","activo":true}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nombre").value("Escribe el nombre del servicio."))
                .andExpect(jsonPath("$.campos.precio").value("El precio no puede ser negativo."))
                .andExpect(jsonPath("$.campos.foto").value("Elige una foto de la lista."));
        api.perform(post("/api/panel/servicios").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(SERVICIO.replace("\"minutos\":40", "\"minutos\":42")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.minutos").value("Usa minutos de 5 en 5 (30, 45, 60…)."));
    }

    @Test
    void elOrdenNuevoSeGuardaYDebeTraerTodos() throws Exception {
        MockHttpSession s = entrar("admin");
        api.perform(put("/api/panel/servicios/orden").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"ids":["degradado","corte-clasico","corte-y-barba","perfilado-barba",
                                 "afeitado-navaja","corte-infantil","lavado-masaje"]}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("degradado"));
        api.perform(get("/api/servicios")).andExpect(jsonPath("$[0].id").value("degradado"));
        api.perform(put("/api/panel/servicios/orden").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[\"degradado\"]}"))
                .andExpect(status().isConflict());
    }

    @Test
    void elAdminAgregaProductosConBeneficios() throws Exception {
        MockHttpSession s = entrar("admin");
        api.perform(post("/api/panel/productos").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Cera de prueba","categoria":"Cabello","tamano":"80 g","precio":40,
                                 "detalle":"Fijación fuerte.","stock":0,"foto":"","activo":true,"lema":"",
                                 "modoUso":"","beneficios":["Fijación fuerte","  ","Acabado mate"],"composicion":""}"""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("cera-de-prueba"))
                .andExpect(jsonPath("$.beneficios.length()").value(2));
        api.perform(get("/api/productos/cera-de-prueba"))
                .andExpect(jsonPath("$.disponible").value(false))
                .andExpect(jsonPath("$.beneficios[1]").value("Acabado mate"));
        api.perform(post("/api/panel/productos").session(s).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Otra","categoria":"Ropa","tamano":"1","precio":1,"detalle":"x",
                                 "stock":1,"foto":"","activo":true}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.categoria").value("Elige una categoría de la lista."));
    }

    @Test
    void sinTokenCsrfNoSeGuarda() throws Exception {
        MockHttpSession s = entrar("admin");
        api.perform(put("/api/panel/servicios/corte-clasico").session(s)
                        .contentType(MediaType.APPLICATION_JSON).content(SERVICIO))
                .andExpect(status().isForbidden());
    }
}
