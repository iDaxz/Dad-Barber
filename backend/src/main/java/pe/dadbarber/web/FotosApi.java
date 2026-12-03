package pe.dadbarber.web;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.dadbarber.agenda.ErrorAgenda;

/**
 * Fotos subidas desde el panel. Subir es solo para ADMIN (va bajo /api/panel, con CSRF);
 * verlas es público, porque salen en la web. Una foto no cambia nunca: si se sube otra, tiene otro id.
 */
@RestController
public class FotosApi {

    /** El panel las achica antes de subir; esto es solo un tope. */
    static final int MAXIMO_BYTES = 3 * 1024 * 1024;

    public record FotoSubida(String url) {
    }

    private final JdbcTemplate jdbc;

    public FotosApi(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Cuerpo: la imagen tal cual (JPEG, PNG o WebP). El tipo se deduce de los bytes, no del encabezado. */
    @PostMapping(path = "/api/panel/fotos", consumes = MediaType.ALL_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public FotoSubida subir(@RequestBody(required = false) byte[] datos) {
        if (datos == null || datos.length == 0) {
            throw new ErrorAgenda(HttpStatus.BAD_REQUEST, "No llegó ninguna foto.");
        }
        if (datos.length > MAXIMO_BYTES) {
            throw new ErrorAgenda(HttpStatus.BAD_REQUEST, "La foto pesa demasiado. Prueba con otra más liviana.");
        }
        String tipo = tipoDe(datos);
        if (tipo == null) {
            throw new ErrorAgenda(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Sube una foto en JPG, PNG o WebP.");
        }
        UUID id = UUID.randomUUID();
        jdbc.update("insert into foto_subida (id, tipo, datos) values (?, ?, ?)", id, tipo, datos);
        return new FotoSubida("/api/fotos/" + id);
    }

    @GetMapping("/api/fotos/{id}")
    public ResponseEntity<byte[]> ver(@PathVariable UUID id) {
        Map<String, Object> f = jdbc.queryForList("select tipo, datos from foto_subida where id = ?", id)
                .stream().findFirst()
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND, "Esa foto no existe."));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType((String) f.get("tipo")))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .body((byte[]) f.get("datos"));
    }

    /** JPEG, PNG o WebP según la firma del archivo; null si es otra cosa. */
    static String tipoDe(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "image/png";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
