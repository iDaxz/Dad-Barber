package pe.dadbarber.panel;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.dadbarber.agenda.ErrorAgenda;
import pe.dadbarber.catalog.Producto;
import pe.dadbarber.catalog.ProductoRepository;
import pe.dadbarber.catalog.Servicio;
import pe.dadbarber.catalog.ServicioRepository;

/**
 * Servicios y productos desde el panel: lista completa (también los ocultos), agregar, editar y ordenar.
 * No se borra nada: las citas viejas apuntan a sus servicios. Para sacar algo de la web se oculta (activo = false).
 */
@Service
public class PanelCatalogo {

    /** Solo fotos del propio sitio (carpeta /img). Vacío = sin foto. */
    static final String FOTO = "^$|^/img/[a-z0-9][a-z0-9-]*\\.(webp|jpg|jpeg|png)$";

    public record FichaServicio(
            @NotBlank(message = "Escribe el nombre del servicio.")
            @Size(max = 40, message = "Usa 40 letras como máximo.") String nombre,
            @NotNull(message = "Indica cuántos minutos dura.")
            @Min(value = 5, message = "Dura al menos 5 minutos.")
            @Max(value = 240, message = "Dura como máximo 4 horas (240 min).") Integer minutos,
            @NotNull(message = "Escribe el precio.")
            @DecimalMin(value = "0", message = "El precio no puede ser negativo.")
            @DecimalMax(value = "9999", message = "El precio es demasiado alto.")
            @Digits(integer = 4, fraction = 2, message = "Usa como máximo dos decimales.") BigDecimal precio,
            @NotBlank(message = "Escribe una descripción corta.")
            @Size(max = 160, message = "Usa 160 letras como máximo.") String detalle,
            boolean complemento,
            @Pattern(regexp = FOTO, message = "Elige una foto de la lista.") String foto,
            boolean activo) {
    }

    public record FichaProducto(
            @NotBlank(message = "Escribe el nombre del producto.")
            @Size(max = 40, message = "Usa 40 letras como máximo.") String nombre,
            @NotBlank(message = "Elige la categoría.")
            @Pattern(regexp = "Cabello|Barba|Afeitado|Accesorios", message = "Elige una categoría de la lista.") String categoria,
            @NotBlank(message = "Escribe el tamaño (por ejemplo, 100 g).")
            @Size(max = 16, message = "Usa 16 letras como máximo.") String tamano,
            @NotNull(message = "Escribe el precio.")
            @DecimalMin(value = "0", message = "El precio no puede ser negativo.")
            @DecimalMax(value = "9999", message = "El precio es demasiado alto.")
            @Digits(integer = 4, fraction = 2, message = "Usa como máximo dos decimales.") BigDecimal precio,
            @NotBlank(message = "Escribe una descripción corta.")
            @Size(max = 120, message = "Usa 120 letras como máximo.") String detalle,
            @NotNull(message = "Escribe cuántos hay en tienda.")
            @Min(value = 0, message = "El stock no puede ser negativo.")
            @Max(value = 9999, message = "El stock es demasiado alto.") Integer stock,
            @Pattern(regexp = FOTO, message = "Elige una foto de la lista.") String foto,
            boolean activo,
            @Size(max = 60, message = "Usa 60 letras como máximo.") String lema,
            @Size(max = 300, message = "Usa 300 letras como máximo.") String modoUso,
            @Size(max = 5, message = "Pon hasta 5 beneficios.")
            List<@Size(max = 40, message = "Cada beneficio, 40 letras como máximo.") String> beneficios,
            @Size(max = 200, message = "Usa 200 letras como máximo.") String composicion) {
    }

    public record NuevoOrden(@NotEmpty(message = "Falta el orden.") List<@NotBlank String> ids) {
    }

    public record ServicioPanel(String id, String nombre, int minutos, BigDecimal precio, String detalle,
            boolean complemento, String foto, boolean activo, int orden) {
        static ServicioPanel de(Servicio s) {
            return new ServicioPanel(s.getId(), s.getNombre(), s.getMinutos(), s.getPrecio(), s.getDetalle(),
                    s.isComplemento(), s.getFoto(), s.isActivo(), s.getOrden());
        }
    }

    public record ProductoPanel(String id, String nombre, String categoria, String tamano, BigDecimal precio,
            String detalle, int stock, String foto, boolean activo, int orden, String lema, String modoUso,
            List<String> beneficios, String composicion) {
        static ProductoPanel de(Producto p) {
            return new ProductoPanel(p.getId(), p.getNombre(), p.getCategoria(), p.getTamano(), p.getPrecio(),
                    p.getDetalle(), p.getStock(), p.getFoto(), p.isActivo(), p.getOrden(), p.getLema(),
                    p.getModoUso(), separar(p.getBeneficios()), p.getComposicion());
        }
    }

    private final ServicioRepository servicios;
    private final ProductoRepository productos;

    public PanelCatalogo(ServicioRepository servicios, ProductoRepository productos) {
        this.servicios = servicios;
        this.productos = productos;
    }

    // ---- Servicios ----

    @Transactional(readOnly = true)
    public List<ServicioPanel> servicios() {
        return servicios.findAllByOrderByOrden().stream().map(ServicioPanel::de).toList();
    }

    @Transactional
    public ServicioPanel crearServicio(FichaServicio f) {
        List<Servicio> todos = servicios.findAllByOrderByOrden();
        String id = idLibre(f.nombre(), servicios::existsById);
        Servicio s = new Servicio(id, siguienteOrden(todos.stream().map(Servicio::getOrden).toList()));
        aplicar(s, f);
        return ServicioPanel.de(servicios.save(s));
    }

    @Transactional
    public ServicioPanel editarServicio(String id, FichaServicio f) {
        Servicio s = servicios.findById(id)
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND, "Ese servicio ya no existe."));
        aplicar(s, f);
        return ServicioPanel.de(s);
    }

    @Transactional
    public List<ServicioPanel> ordenarServicios(List<String> ids) {
        Map<String, Servicio> porId = servicios.findAll().stream()
                .collect(Collectors.toMap(Servicio::getId, Function.identity()));
        validarOrden(ids, porId.keySet());
        for (int i = 0; i < ids.size(); i++) {
            porId.get(ids.get(i)).setOrden((short) (i + 1));
        }
        servicios.flush();
        return servicios();
    }

    private static void aplicar(Servicio s, FichaServicio f) {
        if (f.minutos() % 5 != 0) {
            throw campo("minutos", "Usa minutos de 5 en 5 (30, 45, 60…).");
        }
        s.actualizar(limpio(f.nombre()), f.minutos().shortValue(), f.precio(), limpio(f.detalle()),
                f.complemento(), vacioANulo(f.foto()), f.activo());
    }

    // ---- Productos ----

    @Transactional(readOnly = true)
    public List<ProductoPanel> productos() {
        return productos.findAllByOrderByOrden().stream().map(ProductoPanel::de).toList();
    }

    @Transactional
    public ProductoPanel crearProducto(FichaProducto f) {
        List<Producto> todos = productos.findAllByOrderByOrden();
        String id = idLibre(f.nombre(), productos::existsById);
        Producto p = new Producto(id, siguienteOrden(todos.stream().map(Producto::getOrden).toList()));
        aplicar(p, f);
        return ProductoPanel.de(productos.save(p));
    }

    @Transactional
    public ProductoPanel editarProducto(String id, FichaProducto f) {
        Producto p = productos.findById(id)
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND, "Ese producto ya no existe."));
        aplicar(p, f);
        return ProductoPanel.de(p);
    }

    @Transactional
    public List<ProductoPanel> ordenarProductos(List<String> ids) {
        Map<String, Producto> porId = productos.findAll().stream()
                .collect(Collectors.toMap(Producto::getId, Function.identity()));
        validarOrden(ids, porId.keySet());
        for (int i = 0; i < ids.size(); i++) {
            porId.get(ids.get(i)).setOrden((short) (i + 1));
        }
        productos.flush();
        return productos();
    }

    private static void aplicar(Producto p, FichaProducto f) {
        List<String> beneficios = f.beneficios() == null ? List.of()
                : f.beneficios().stream().map(PanelCatalogo::limpio).filter(b -> !b.isEmpty()).toList();
        if (beneficios.stream().anyMatch(b -> b.contains("·"))) {
            throw campo("beneficios", "Escribe cada beneficio en su propia línea, sin el signo «·».");
        }
        p.actualizar(limpio(f.nombre()), f.categoria(), limpio(f.tamano()), f.precio(), limpio(f.detalle()),
                f.stock(), vacioANulo(f.foto()), f.activo(), limpio(f.lema()), limpio(f.modoUso()),
                String.join(" · ", beneficios), limpio(f.composicion()));
    }

    // ---- Ayudas ----

    /** El orden nuevo debe traer todos los ids, cada uno una vez. */
    static void validarOrden(List<String> ids, java.util.Set<String> existentes) {
        if (ids.size() != existentes.size() || !new HashSet<>(ids).equals(existentes)) {
            throw new ErrorAgenda(HttpStatus.CONFLICT,
                    "La lista cambió mientras la ordenabas. Recarga la página e inténtalo de nuevo.");
        }
    }

    static short siguienteOrden(List<Short> ordenes) {
        return (short) (ordenes.stream().mapToInt(Short::intValue).max().orElse(0) + 1);
    }

    /** "Corte & Barba Ñandú" → "corte-barba-nandu"; si ya existe, "-2", "-3"… */
    static String idLibre(String nombre, Predicate<String> existe) {
        String base = Normalizer.normalize(nombre, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (base.length() > 40) {
            base = base.substring(0, 40).replaceAll("-+$", "");
        }
        if (base.isEmpty()) {
            base = "item";
        }
        String id = base;
        for (int n = 2; existe.test(id) || id.equals("orden"); n++) {
            id = base + "-" + n;
        }
        return id;
    }

    private static List<String> separar(String beneficios) {
        if (beneficios == null || beneficios.isBlank()) {
            return List.of();
        }
        return new ArrayList<>(Arrays.stream(beneficios.split("·")).map(String::trim).filter(b -> !b.isEmpty()).toList());
    }

    /** Sin espacios de más (también los dobles en medio). */
    static String limpio(String s) {
        return s == null ? "" : s.strip().replaceAll("[ \\t]+", " ");
    }

    private static String vacioANulo(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }

    static ErrorAgenda campo(String campo, String texto) {
        return new ErrorAgenda(HttpStatus.BAD_REQUEST, texto, Map.of(campo, texto));
    }
}
