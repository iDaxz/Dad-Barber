package pe.dadbarber;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import pe.dadbarber.agenda.Bloqueo;
import pe.dadbarber.agenda.ErrorAgenda;
import pe.dadbarber.agenda.Reserva;
import pe.dadbarber.agenda.Reservas;
import pe.dadbarber.avisos.AvisosCita;

@SpringBootTest
@ActiveProfiles("test")
class AgendaTest {

    private static final ZoneId LIMA = ZoneId.of("America/Lima");

    @Autowired WebApplicationContext contexto;
    @Autowired Reservas reservas;
    @Autowired JdbcTemplate jdbc;
    @Autowired AvisosCita avisosCita;

    MockMvc api;
    /** Un martes con al menos 2 días de margen: ese día atienden los cuatro barberos. */
    LocalDate martes;

    @BeforeEach
    void preparar() {
        api = MockMvcBuilders.webAppContextSetup(contexto).build();
        jdbc.update("delete from reserva");
        jdbc.update("delete from bloqueo");
        martes = LocalDate.now(LIMA).plusDays(2).with(TemporalAdjusters.nextOrSame(DayOfWeek.TUESDAY));
    }

    private LocalDateTime a(String hora) {
        return martes.atTime(LocalTime.parse(hora));
    }

    private Reservas.Datos cliente(String celular) {
        return new Reservas.Datos("Carlos Rojas", celular, null, null);
    }

    @Test
    void catalogoConDatosAprobados() throws Exception {
        api.perform(get("/api/servicios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7))
                .andExpect(jsonPath("$[0].nombre").value("Corte clásico"))
                .andExpect(jsonPath("$[0].precio").value(35));
        api.perform(get("/api/barberos"))
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].id").value("ernesto"))
                .andExpect(jsonPath("$[0].bio.length()").value(3));
        api.perform(get("/api/horario"))
                .andExpect(jsonPath("$.length()").value(6)); // domingo cerrado
        api.perform(get("/api/productos/pomada-mate"))
                .andExpect(jsonPath("$.lema").value("Fijación media, acabado mate"))
                .andExpect(jsonPath("$.beneficios.length()").value(3));
        api.perform(get("/api/productos/no-existe"))
                .andExpect(status().isNotFound());
    }

    @Test
    void disponibilidadDelMartes() throws Exception {
        api.perform(get("/api/disponibilidad").param("fecha", martes.toString()).param("servicio", "corte-y-barba"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.abierto").value(true))
                .andExpect(jsonPath("$.duracionMinutos").value(60))
                .andExpect(jsonPath("$.barberos.length()").value(4))
                .andExpect(jsonPath("$.barberos[0].horas[0]").value("10:00"))
                // la última hora posible para 60 minutos antes del cierre de las 21:00
                .andExpect(jsonPath("$.barberos[0].horas[-1]").value("20:00"));
    }

    @Test
    void domingoCerradoYLavadoSoloNo() throws Exception {
        LocalDate domingo = martes.with(TemporalAdjusters.next(DayOfWeek.SUNDAY));
        api.perform(get("/api/disponibilidad").param("fecha", domingo.toString()).param("servicio", "corte-clasico"))
                .andExpect(jsonPath("$.abierto").value(false))
                .andExpect(jsonPath("$.aviso").value("Ese día el local está cerrado."));
        api.perform(get("/api/disponibilidad").param("fecha", martes.toString()).param("servicio", "lavado-masaje"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void reservaCompletaConCodigo() throws Exception {
        String cuerpo = """
                {"servicio":"degradado","extra":"lavado-masaje","barbero":"diego","inicio":"%s"}
                """.formatted(a("10:00"));
        String bloqueo = api.perform(post("/api/reservas/bloqueos").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.barbero").value("Diego Quispe"))
                .andReturn().getResponse().getContentAsString();
        String token = bloqueo.replaceAll(".*\"token\":\"([^\"]+)\".*", "$1");

        // Mientras está apartada, nadie más ve las 10:00 de Diego
        api.perform(get("/api/disponibilidad").param("fecha", martes.toString())
                        .param("servicio", "corte-clasico").param("barbero", "diego"))
                .andExpect(jsonPath("$.barberos[0].horas[0]").value("11:15"));

        api.perform(post("/api/reservas").contentType(MediaType.APPLICATION_JSON).content("""
                        {"token":"%s","nombre":"Carlos Rojas","celular":"987654321"}
                        """.formatted(token)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value(org.hamcrest.Matchers.matchesPattern("^DB-[A-HJKMNP-Z2-9]{5}$")))
                .andExpect(jsonPath("$.precio").value(55)) // 40 + 15
                .andExpect(jsonPath("$.estado").value("CONFIRMADA"));

        // El local se entera: aviso para el panel (sin CallMeBot configurado, el WhatsApp queda apagado)
        var aviso = jdbc.queryForMap("select a.texto, a.whatsapp, a.leido from aviso a join reserva r on r.id = a.reserva_id");
        assertThat((String) aviso.get("texto"))
                .matches("^Cita nueva · DB-[A-Z0-9]{5} · Degradado \\+ lavado y masaje capilar con Diego · mar \\d+, 10:00$");
        assertThat(aviso.get("whatsapp")).isEqualTo("DESACTIVADO");
        assertThat(aviso.get("leido")).isNull();
    }

    @Test
    void mensajeDeWhatsAppParaElLocal() {
        Bloqueo b = reservas.apartar("corte-y-barba", null, "diego", a("16:30"));
        Reserva r = reservas.confirmar(b.getToken(), new Reservas.Datos("Carlos Rojas", "987654321", null, "Barba corta"));
        String m = avisosCita.mensajeWhatsApp(new AvisosCita.Cita(r, "Corte y barba", null, "Diego", 60));
        assertThat(m).startsWith("*Cita nueva · " + r.getCodigo() + "*\nCorte y barba con Diego\nMartes ")
                .contains(", 16:30 (60 min)\nCliente: Carlos Rojas\nCelular: 987 654 321 · wa.me/51987654321\nNota: Barba corta\nTotal: S/ 58");
    }

    @Test
    void formularioConMensajesClaros() throws Exception {
        api.perform(post("/api/reservas").contentType(MediaType.APPLICATION_JSON).content("""
                        {"token":"%s","nombre":"","celular":"12345","correo":"carlos@"}
                        """.formatted(UUID.randomUUID())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.celular").value("Escribe un celular de 9 dígitos que empiece en 9."))
                .andExpect(jsonPath("$.campos.correo").value("Revisa el correo, falta la @ o el dominio."));
    }

    @Test
    void proximaHoraDeCadaBarbero() throws Exception {
        api.perform(get("/api/barberos/proximas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].barberoId").value("ernesto"))
                .andExpect(jsonPath("$[0].hora").value(org.hamcrest.Matchers.matchesPattern("^[0-9]{2}:[0-9]{2}$")));
    }

    @Test
    void primeroLibreAsignaEnOrden() {
        Bloqueo uno = reservas.apartar("corte-clasico", null, Reservas.PRIMERO_LIBRE, a("12:00"));
        Bloqueo dos = reservas.apartar("corte-clasico", null, Reservas.PRIMERO_LIBRE, a("12:00"));
        assertThat(uno.getBarberoId()).isEqualTo("ernesto");
        assertThat(dos.getBarberoId()).isEqualTo("diego");
    }

    @Test
    void unaCitaPorCelularAlDia() {
        Bloqueo b1 = reservas.apartar("corte-clasico", null, "luis", a("15:00"));
        reservas.confirmar(b1.getToken(), cliente("911222333"));
        Bloqueo b2 = reservas.apartar("corte-clasico", null, "luis", a("17:00"));
        assertThatThrownBy(() -> reservas.confirmar(b2.getToken(), cliente("911222333")))
                .isInstanceOf(ErrorAgenda.class)
                .hasMessageContaining("Ya tienes una cita el martes");
    }

    @Test
    void bloqueoVencidoNoSeConfirma() {
        Bloqueo b = reservas.apartar("corte-clasico", null, "joaquin", a("16:00"));
        jdbc.update("update bloqueo set expira = now() - interval '1 minute' where token = ?", b.getToken());
        assertThatThrownBy(() -> reservas.confirmar(b.getToken(), cliente("922333444")))
                .isInstanceOf(ErrorAgenda.class)
                .hasMessageContaining("Tu hora se liberó");
    }

    @Test
    void dosClientesALaVezSoloUnoSeQuedaConLaHora() throws Exception {
        int clientes = 8;
        ExecutorService hilos = Executors.newFixedThreadPool(clientes);
        CountDownLatch largada = new CountDownLatch(1);
        List<Future<Bloqueo>> intentos = new ArrayList<>();
        for (int i = 0; i < clientes; i++) {
            Callable<Bloqueo> intento = () -> {
                largada.await();
                return reservas.apartar("corte-clasico", null, "ernesto", a("18:00"));
            };
            intentos.add(hilos.submit(intento));
        }
        largada.countDown();
        int ganadores = 0;
        for (Future<Bloqueo> f : intentos) {
            try {
                f.get();
                ganadores++;
            } catch (java.util.concurrent.ExecutionException e) {
                assertThat(e.getCause()).isInstanceOf(ErrorAgenda.class);
            }
        }
        hilos.shutdown();
        assertThat(ganadores).isEqualTo(1);
    }

    @Test
    void laBaseRechazaCitasCruzadasAunqueSeSalteLaApp() {
        String sql = """
                insert into reserva (id, codigo, barbero_id, servicio_id, inicio, fin, precio, cliente, celular)
                values (?, ?, 'diego', 'corte-clasico', ?::timestamptz, ?::timestamptz, 35, 'Prueba', '900000000')
                """;
        String inicio = a("19:00").atZone(LIMA).toOffsetDateTime().toString();
        String fin = a("19:30").atZone(LIMA).toOffsetDateTime().toString();
        String cruzaInicio = a("19:15").atZone(LIMA).toOffsetDateTime().toString();
        String cruzaFin = a("19:45").atZone(LIMA).toOffsetDateTime().toString();
        jdbc.update(sql, UUID.randomUUID(), "DB-AAAAA", inicio, fin);
        assertThatThrownBy(() -> jdbc.update(sql, UUID.randomUUID(), "DB-BBBBB", cruzaInicio, cruzaFin))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("reserva_sin_cruce");
        // Una cita cancelada ya no ocupa el sillón
        jdbc.update("update reserva set estado = ? where codigo = 'DB-AAAAA'", Reserva.Estado.CANCELADA.name());
        jdbc.update(sql, UUID.randomUUID(), "DB-BBBBB", cruzaInicio, cruzaFin);
    }
}
