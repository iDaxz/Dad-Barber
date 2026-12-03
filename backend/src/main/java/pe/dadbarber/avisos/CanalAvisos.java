package pe.dadbarber.avisos;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Avisos en tiempo real para el panel (Server-Sent Events). Cada panel abierto mantiene una
 * conexión; cuando se guarda una cita nueva, a todos les llega el aviso al instante.
 * Si la conexión se corta, el navegador se vuelve a conectar solo.
 */
@Component
public class CanalAvisos {

    private static final Logger log = LoggerFactory.getLogger(CanalAvisos.class);
    /** Una conexión dura 30 minutos; luego el navegador abre otra. */
    private static final Duration DURACION = Duration.ofMinutes(30);

    /** Se publica al guardar el aviso; sale por el canal cuando la cita ya quedó guardada. */
    public record AvisoNuevo(Object aviso) {
    }

    private final List<SseEmitter> abiertos = new CopyOnWriteArrayList<>();

    public SseEmitter abrir() {
        SseEmitter e = new SseEmitter(DURACION.toMillis());
        abiertos.add(e);
        e.onCompletion(() -> abiertos.remove(e));
        e.onTimeout(() -> abiertos.remove(e));
        e.onError(x -> abiertos.remove(e));
        enviar(e, SseEmitter.event().comment("conectado"));
        return e;
    }

    @TransactionalEventListener
    public void alGuardar(AvisoNuevo nuevo) {
        abiertos.forEach(e -> enviar(e, SseEmitter.event().name("aviso").data(nuevo.aviso())));
    }

    /** Un latido cada 25 s para que proxies y navegadores no cierren la conexión por inactividad. */
    @Scheduled(fixedRate = 25_000)
    void latido() {
        abiertos.forEach(e -> enviar(e, SseEmitter.event().comment("latido")));
    }

    int conectados() {
        return abiertos.size();
    }

    private void enviar(SseEmitter e, SseEmitter.SseEventBuilder evento) {
        try {
            e.send(evento);
        } catch (IOException | IllegalStateException ex) {
            abiertos.remove(e);
            log.debug("Panel desconectado: {}", ex.toString());
        }
    }
}
