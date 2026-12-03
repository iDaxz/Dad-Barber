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
class PanelResumenTest {

    private static final ZoneId LIMA = ZoneId.of("America/Lima");

    @Autowired WebApplicationContext contexto;
    @Autowired JdbcTemplate jdbc;

    MockMvc api;
    /** Día 1 del mes pasado: "mes-pasado" da números que no dependen del día de hoy. */
    LocalDate mesPasado;

    @BeforeEach
    void preparar() {
        api = MockMvcBuilders.webAppContextSetup(contexto).apply(SecurityMockMvcConfigurers.springSecurity()).build();
        limpiar();
        mesPasado = LocalDate.now(LIMA).withDayOfMonth(1).minusMonths(1);
        // Martes y miércoles: días que el local abre (el domingo cierra y saldría aparte)
        LocalDate d3 = mesPasado.with(TemporalAdjusters.firstInMonth(DayOfWeek.TUESDAY));
        LocalDate d4 = d3.plusDays(1);

        // Rosa ya era clienta (vino hace dos meses) y volvió; Mario vino por primera vez
        cita("DB-RSAA2", "diego", "degradado", mesPasado.minusMonths(1).withDayOfMonth(10), "COMPLETADA", "911111111", 40);
        cita("DB-RSAA3", "diego", "degradado", d3, "COMPLETADA", "911111111", 40);
        cita("DB-MARZ2", "luis", "corte-clasico", d4, "COMPLETADA", "922222222", 35);
        cita("DB-MARZ3", "luis", "corte-clasico", d4.plusDays(7), "NO_ASISTIO", "922222222", 35);
        cita("DB-MARZ4", "diego", "degradado", d3.plusDays(7), "CANCELADA", "922222222", 40);
        // Pasó y nadie la marcó
        cita("DB-SNMK2", "joaquin", "perfilado-barba", d4.plusDays(14), "CONFIRMADA", "933333333", 27);

        // Un pedido entregado el mes pasado (2 × S/ 45) y otro todavía separado, que no cuenta
        pedido("PD-AAAA2", "ENTREGADO", 2, d3);
        pedido("PD-AAAA3", "SEPARADO", 1, d3);
    }

    @AfterEach
    void limpiar() {
        jdbc.update("delete from pedido");
        jdbc.update("delete from reserva");
    }

    private void cita(String codigo, String barbero, String servicio, LocalDate dia, String estado, String celular,
            int precio) {
        var inicio = dia.atTime(LocalTime.of(11, 0)).atZone(LIMA).toOffsetDateTime();
        jdbc.update("""
                insert into reserva (id, codigo, barbero_id, servicio_id, inicio, fin, precio, cliente, celular, estado)
                values (?, ?, ?, ?, ?, ?, ?, 'Cliente', ?, ?)
                """, UUID.randomUUID(), codigo, barbero, servicio, inicio, inicio.plusMinutes(30), precio, celular, estado);
    }

    private void pedido(String codigo, String estado, int cantidad, LocalDate dia) {
        var cuando = dia.atTime(LocalTime.of(15, 0)).atZone(LIMA).toOffsetDateTime();
        jdbc.update("""
                insert into pedido (id, codigo, producto_id, producto, precio, cantidad, cliente, celular, estado, creado, cambiado)
                values (?, ?, 'pomada-mate', 'Pomada mate 100 g', 45, ?, 'Rosa', '911111111', ?, ?, ?)
                """, UUID.randomUUID(), codigo, cantidad, estado, cuando, cuando);
    }

    private MockHttpSession entrar() throws Exception {
        return (MockHttpSession) api.perform(post("/api/panel/entrar").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correo\":\"admin@dad-barber.example\",\"clave\":\"clave-admin-de-prueba\"}"))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    @Test
    void elMesPasadoSumaLoMarcadoEnElPanel() throws Exception {
        MockHttpSession s = entrar();
        api.perform(get("/api/panel/resumen?periodo=mes-pasado").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.desde").value(mesPasado.toString()))
                .andExpect(jsonPath("$.hasta").value(mesPasado.withDayOfMonth(mesPasado.lengthOfMonth()).toString()))
                // 40 + 35 de citas completadas, 90 del pedido entregado
                .andExpect(jsonPath("$.ingresos.citas").value(75))
                .andExpect(jsonPath("$.ingresos.pedidos").value(90))
                .andExpect(jsonPath("$.ingresos.total").value(165))
                .andExpect(jsonPath("$.ingresosAnterior.total").value(40))
                .andExpect(jsonPath("$.citas.atendidas").value(2))
                .andExpect(jsonPath("$.citas.faltas").value(1))
                .andExpect(jsonPath("$.citas.canceladas").value(1))
                .andExpect(jsonPath("$.citas.sinMarcar").value(1))
                .andExpect(jsonPath("$.citasAnterior.atendidas").value(1))
                .andExpect(jsonPath("$.clientes.atendidos").value(2))
                .andExpect(jsonPath("$.clientes.nuevos").value(1))
                .andExpect(jsonPath("$.clientes.volvieron").value(1))
                .andExpect(jsonPath("$.productos[0].unidades").value(2))
                .andExpect(jsonPath("$.productos.length()").value(1))
                // Degradado: 1 (la cancelada no cuenta); corte clásico: 2 (con la falta)
                .andExpect(jsonPath("$.servicios[0].nombre").value("Corte clásico"))
                .andExpect(jsonPath("$.servicios[0].veces").value(2))
                .andExpect(jsonPath("$.barberos[?(@.id == 'diego')].citas").value(org.hamcrest.Matchers.contains(1)))
                .andExpect(jsonPath("$.barberos[?(@.id == 'diego')].ingresos").value(org.hamcrest.Matchers.contains(40.0)))
                .andExpect(jsonPath("$.barberos[?(@.id == 'ernesto')].citas").value(org.hamcrest.Matchers.contains(0)))
                .andExpect(jsonPath("$.dias.length()").value(6));
    }

    @Test
    void laSemanaYElMesTambienResponden() throws Exception {
        MockHttpSession s = entrar();
        LocalDate hoy = LocalDate.now(LIMA);
        api.perform(get("/api/panel/resumen?periodo=semana").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasta").value(hoy.toString()))
                .andExpect(jsonPath("$.anteriorHasta").value(hoy.minusWeeks(1).toString()));
        api.perform(get("/api/panel/resumen?periodo=mes").session(s))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.desde").value(hoy.withDayOfMonth(1).toString()));
        api.perform(get("/api/panel/resumen?periodo=anio").session(s)).andExpect(status().isBadRequest());
    }

    @Test
    void sinSesionNoSeVe() throws Exception {
        api.perform(get("/api/panel/resumen")).andExpect(status().isUnauthorized());
    }
}
