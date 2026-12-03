package pe.dadbarber;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(properties = {
        "barberia.panel.admin.correo=admin@dad-barber.example",
        "barberia.panel.admin.clave=clave-admin-de-prueba",
})
@ActiveProfiles("test")
class PedidosTest {

    @Autowired WebApplicationContext contexto;
    @Autowired JdbcTemplate jdbc;

    MockMvc api;
    int stockOriginal;

    @BeforeEach
    void preparar() {
        api = MockMvcBuilders.webAppContextSetup(contexto).apply(SecurityMockMvcConfigurers.springSecurity()).build();
        limpiar();
        stockOriginal = stock();
        jdbc.update("update producto set stock = 5 where id = 'pomada-mate'");
    }

    @AfterEach
    void limpiar() {
        jdbc.update("delete from pedido");
        jdbc.update("delete from reserva");
        if (stockOriginal > 0) {
            jdbc.update("update producto set stock = ? where id = 'pomada-mate'", stockOriginal);
        }
    }

    private int stock() {
        return jdbc.queryForObject("select stock from producto where id = 'pomada-mate'", Integer.class);
    }

    private ResultActions pedir(String producto, int cantidad, String nombre, String celular) throws Exception {
        return api.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content("""
                {"producto":"%s","cantidad":%d,"nombre":"%s","celular":"%s"}
                """.formatted(producto, cantidad, nombre, celular)));
    }

    private String codigo(ResultActions r) throws Exception {
        return JsonPath.read(r.andReturn().getResponse().getContentAsString(), "$.codigo");
    }

    private MockHttpSession entrar() throws Exception {
        return (MockHttpSession) api.perform(post("/api/panel/entrar").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"admin@dad-barber.example\",\"clave\":\"clave-admin-de-prueba\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    private ResultActions cambiar(MockHttpSession s, String codigo, String estado) throws Exception {
        return api.perform(post("/api/panel/pedidos/" + codigo + "/estado").session(s).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"" + estado + "\"}"));
    }

    @Test
    void elPedidoSeGuardaConCodigoYAvisaAlPanel() throws Exception {
        ResultActions r = pedir("pomada-mate", 2, "  Rosa Pérez ", "911111111")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value(org.hamcrest.Matchers.matchesPattern("^PD-[A-HJKMNP-Z2-9]{5}$")))
                .andExpect(jsonPath("$.producto").value("Pomada mate 100 g"))
                .andExpect(jsonPath("$.total").value(90))
                .andExpect(jsonPath("$.cliente").value("Rosa Pérez"));
        String codigo = codigo(r);
        // Pedir no toca el stock: recién al separarlo
        assertThat(stock()).isEqualTo(5);

        MockHttpSession s = entrar();
        api.perform(get("/api/panel/pedidos").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigo").value(codigo))
                .andExpect(jsonPath("$[0].estado").value("NUEVO"))
                .andExpect(jsonPath("$[0].cantidad").value(2))
                .andExpect(jsonPath("$[0].stock").value(5))
                .andExpect(jsonPath("$[0].esCliente").value(false));
        api.perform(get("/api/panel/avisos").session(s))
                .andExpect(jsonPath("$.avisos[0].tipo").value("PEDIDO_NUEVO"))
                .andExpect(jsonPath("$.avisos[0].codigo").value(codigo))
                .andExpect(jsonPath("$.avisos[0].texto").value("Pedido nuevo · " + codigo + " · Pomada mate 100 g × 2 · Rosa Pérez"));
    }

    @Test
    void separarBajaElStockYCancelarloLoDevuelve() throws Exception {
        String codigo = codigo(pedir("pomada-mate", 3, "Rosa", "911111111").andExpect(status().isCreated()));
        MockHttpSession s = entrar();

        cambiar(s, codigo, "SEPARADO").andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("SEPARADO"))
                .andExpect(jsonPath("$.stock").value(2));
        assertThat(stock()).isEqualTo(2);

        cambiar(s, codigo, "CANCELADO").andExpect(status().isOk());
        assertThat(stock()).isEqualTo(5);
        // Cancelado es final
        cambiar(s, codigo, "ENTREGADO").andExpect(status().isConflict());
    }

    @Test
    void entregarSinSepararTambienBajaElStockUnaSolaVez() throws Exception {
        String a = codigo(pedir("pomada-mate", 1, "Rosa", "911111111"));
        String b = codigo(pedir("pomada-mate", 2, "Mario", "922222222"));
        MockHttpSession s = entrar();

        cambiar(s, a, "ENTREGADO").andExpect(status().isOk());
        cambiar(s, b, "SEPARADO").andExpect(status().isOk());
        cambiar(s, b, "ENTREGADO").andExpect(status().isOk());
        assertThat(stock()).isEqualTo(2);
    }

    @Test
    void noSeSeparaMasDeLoQueHay() throws Exception {
        String codigo = codigo(pedir("pomada-mate", 4, "Rosa", "911111111"));
        jdbc.update("update producto set stock = 2 where id = 'pomada-mate'");
        MockHttpSession s = entrar();
        cambiar(s, codigo, "SEPARADO").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("Solo hay 2")));
        assertThat(stock()).isEqualTo(2);
    }

    @Test
    void laWebValidaElPedido() throws Exception {
        pedir("pomada-mate", 6, "Rosa", "911111111").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Solo nos quedan 5. Baja la cantidad."));
        pedir("pomada-mate", 11, "Rosa", "911111111").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.cantidad").exists());
        pedir("pomada-mate", 1, "R", "811111111").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nombre").exists())
                .andExpect(jsonPath("$.campos.celular").exists());
        pedir("no-existe", 1, "Rosa", "911111111").andExpect(status().isNotFound());
        jdbc.update("update producto set stock = 0 where id = 'pomada-mate'");
        pedir("pomada-mate", 1, "Rosa", "911111111").andExpect(status().isConflict());
    }

    @Test
    void unCelularNoAcumulaMasDeTresPedidosSinAtender() throws Exception {
        for (int i = 0; i < 3; i++) {
            pedir("pomada-mate", 1, "Rosa", "911111111").andExpect(status().isCreated());
        }
        pedir("pomada-mate", 1, "Rosa", "911111111").andExpect(status().isConflict());
        pedir("pomada-mate", 1, "Mario", "922222222").andExpect(status().isCreated());
    }

    @Test
    void elPanelLosEnlazaConLaFichaDelCliente() throws Exception {
        jdbc.update("""
                insert into reserva (id, codigo, barbero_id, servicio_id, inicio, fin, precio, cliente, celular, estado)
                values (gen_random_uuid(), 'DB-RSAA2', 'diego', 'degradado', now() - interval '3 days',
                        now() - interval '3 days' + interval '30 minutes', 40, 'Rosa', '911111111', 'COMPLETADA')
                """);
        String codigo = codigo(pedir("pomada-mate", 1, "Rosa", "911111111"));
        MockHttpSession s = entrar();
        api.perform(get("/api/panel/pedidos").session(s)).andExpect(jsonPath("$[0].esCliente").value(true));
        api.perform(get("/api/panel/clientes/911111111/pedidos").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigo").value(codigo));
    }

    @Test
    void sinSesionNoSeVenNiSeCambian() throws Exception {
        api.perform(get("/api/panel/pedidos")).andExpect(status().isUnauthorized());
        api.perform(post("/api/panel/pedidos/PD-AAAAA/estado").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"SEPARADO\"}"))
                .andExpect(status().isUnauthorized());
    }
}
