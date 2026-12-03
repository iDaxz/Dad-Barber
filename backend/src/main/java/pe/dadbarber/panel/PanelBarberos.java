package pe.dadbarber.panel;

import static pe.dadbarber.panel.PanelCatalogo.campo;
import static pe.dadbarber.panel.PanelCatalogo.limpio;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.dadbarber.agenda.ErrorAgenda;
import pe.dadbarber.agenda.Reserva;
import pe.dadbarber.agenda.ReservaRepository;
import pe.dadbarber.config.ReglasBarberia;
import pe.dadbarber.catalog.Barbero;
import pe.dadbarber.catalog.BarberoRepository;

/**
 * Barberos desde el panel: lista completa (también los ocultos), agregar, editar y ordenar.
 * No se borra nadie: las citas viejas apuntan a su barbero. Ocultarlo lo saca de la web y de Reservar.
 * Las citas ya tomadas no se tocan; el panel avisa cuántas quedan en los días que se quitan.
 */
@Service
public class PanelBarberos {

    /** Foto obligatoria: de la carpeta /img del sitio o subida desde el panel (/api/fotos/{uuid}). */
    static final String FOTO = "^/img/[a-z0-9][a-z0-9-]*\\.(webp|jpg|jpeg|png)$"
            + "|^/api/fotos/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";

    public record FichaBarbero(
            @NotBlank(message = "Escribe el nombre completo.")
            @Size(max = 40, message = "Usa 40 letras como máximo.") String nombre,
            @NotBlank(message = "Escribe cómo le dicen (sale en Reservar).")
            @Size(max = 16, message = "Usa 16 letras como máximo.") String nombreCorto,
            @NotBlank(message = "Escribe el cargo (por ejemplo, Barbero).")
            @Size(max = 30, message = "Usa 30 letras como máximo.") String cargo,
            @NotBlank(message = "Escribe su etiqueta (por ejemplo, Degradados).")
            @Size(max = 24, message = "Usa 24 letras como máximo.") String etiqueta,
            @NotBlank(message = "Escribe su especialidad en una frase.")
            @Size(max = 80, message = "Usa 80 letras como máximo.") String especialidad,
            @Size(max = 1200, message = "Usa 1200 letras como máximo.") String bio,
            @NotNull(message = "Elige los días que atiende.")
            List<@NotNull @Min(value = 1, message = "Día no válido.") @Max(value = 7, message = "Día no válido.") Integer> dias,
            @NotBlank(message = "Sube una foto o elige una de la lista.")
            @Pattern(regexp = FOTO, message = "Sube una foto o elige una de la lista.") String foto,
            boolean activo) {
    }

    /**
     * citasProximas: citas activas desde ahora, por día de la semana (ISO 1 = lunes).
     * citasHoy: citas activas de hoy (también las de horas ya pasadas).
     */
    public record BarberoPanel(String id, String nombre, String nombreCorto, String cargo, String etiqueta,
            String especialidad, String bio, List<Short> dias, String foto, boolean activo, int orden,
            Map<Integer, Integer> citasProximas, int citasHoy) {
    }

    /** Citas tomadas de cada barbero: las que vienen (por día de la semana) y las de hoy. */
    private record Citas(Map<String, Map<Integer, Integer>> proximas, Map<String, Integer> hoy) {
        Map<Integer, Integer> proximasDe(String id) { return proximas.getOrDefault(id, Map.of()); }
        int hoyDe(String id) { return hoy.getOrDefault(id, 0); }
    }

    private final BarberoRepository barberos;
    private final ReservaRepository reservas;
    private final ReglasBarberia reglas;
    private final Clock reloj;

    public PanelBarberos(BarberoRepository barberos, ReservaRepository reservas, ReglasBarberia reglas, Clock reloj) {
        this.barberos = barberos;
        this.reservas = reservas;
        this.reglas = reglas;
        this.reloj = reloj;
    }

    @Transactional(readOnly = true)
    public List<BarberoPanel> barberos() {
        Citas citas = citas();
        return barberos.todosConDias().stream().map(b -> aPanel(b, citas)).toList();
    }

    @Transactional
    public BarberoPanel crear(FichaBarbero f) {
        List<Barbero> todos = barberos.findAll();
        String id = PanelCatalogo.idLibre(f.nombre(), barberos::existsById);
        Barbero b = new Barbero(id, PanelCatalogo.siguienteOrden(todos.stream().map(Barbero::getOrden).toList()));
        aplicar(b, f);
        return aPanel(barberos.save(b), citas());
    }

    @Transactional
    public BarberoPanel editar(String id, FichaBarbero f) {
        Barbero b = barberos.findById(id)
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND, "Ese barbero ya no existe."));
        aplicar(b, f);
        barberos.flush();
        return aPanel(b, citas());
    }

    @Transactional
    public List<BarberoPanel> ordenar(List<String> ids) {
        Map<String, Barbero> porId = barberos.findAll().stream()
                .collect(Collectors.toMap(Barbero::getId, Function.identity()));
        PanelCatalogo.validarOrden(ids, porId.keySet());
        for (int i = 0; i < ids.size(); i++) {
            porId.get(ids.get(i)).setOrden((short) (i + 1));
        }
        barberos.flush();
        return barberos();
    }

    private static void aplicar(Barbero b, FichaBarbero f) {
        TreeSet<Short> dias = f.dias().stream().map(Integer::shortValue).collect(Collectors.toCollection(TreeSet::new));
        if (f.activo() && dias.isEmpty()) {
            throw campo("dias", "Marca al menos un día, o apaga «Mostrar en la web».");
        }
        b.actualizar(limpio(f.nombre()), limpio(f.nombreCorto()), limpio(f.cargo()), limpio(f.especialidad()),
                limpio(f.etiqueta()), f.foto().strip(), bio(f.bio()), dias, f.activo());
    }

    /** Párrafos separados por una línea en blanco; sin espacios de más ni líneas vacías repetidas. */
    static String bio(String texto) {
        if (texto == null) {
            return "";
        }
        return java.util.Arrays.stream(texto.replace("\r", "").split("\n\\s*\n"))
                .map(p -> p.lines().map(PanelCatalogo::limpio).filter(l -> !l.isEmpty())
                        .collect(Collectors.joining(" ")))
                .filter(p -> !p.isEmpty())
                .collect(Collectors.joining("\n\n"));
    }

    private Citas citas() {
        var zona = reglas.zonaHoraria();
        Instant ahora = Instant.now(reloj);
        LocalDate hoy = LocalDate.ofInstant(ahora, zona);
        Map<String, Map<Integer, Integer>> proximas = new TreeMap<>();
        Map<String, Integer> deHoy = new TreeMap<>();
        for (Reserva r : reservas.activasDesde(hoy.atStartOfDay(zona).toInstant(), Reserva.Estado.ACTIVOS)) {
            LocalDate fecha = LocalDate.ofInstant(r.getInicio(), zona);
            if (fecha.equals(hoy)) {
                deHoy.merge(r.getBarberoId(), 1, Integer::sum);
            }
            if (!r.getInicio().isBefore(ahora)) {
                proximas.computeIfAbsent(r.getBarberoId(), k -> new TreeMap<>())
                        .merge(fecha.getDayOfWeek().getValue(), 1, Integer::sum);
            }
        }
        return new Citas(proximas, deHoy);
    }

    private static BarberoPanel aPanel(Barbero b, Citas c) {
        return new BarberoPanel(b.getId(), b.getNombre(), b.getNombreCorto(), b.getCargo(), b.getEtiqueta(),
                b.getEspecialidad(), b.getBio(), b.getDias().stream().sorted().toList(), b.getFoto(), b.isActivo(),
                b.getOrden(), c.proximasDe(b.getId()), c.hoyDe(b.getId()));
    }
}
