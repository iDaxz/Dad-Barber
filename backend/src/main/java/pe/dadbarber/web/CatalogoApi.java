package pe.dadbarber.web;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.dadbarber.agenda.ErrorAgenda;
import pe.dadbarber.catalog.Barbero;
import pe.dadbarber.catalog.BarberoRepository;
import pe.dadbarber.catalog.HorarioLocalRepository;
import pe.dadbarber.catalog.Producto;
import pe.dadbarber.catalog.ProductoRepository;
import pe.dadbarber.catalog.Servicio;
import pe.dadbarber.catalog.ServicioRepository;

/** Catálogo público: horario, barberos, servicios y productos. */
@RestController
@RequestMapping("/api")
public class CatalogoApi {

    private static final java.time.format.DateTimeFormatter HH_MM = java.time.format.DateTimeFormatter.ofPattern("HH:mm");

    /** Horas en formato HH:mm. */
    public record HorarioDia(int diaSemana, String abre, String cierra) {
    }

    /** bio: párrafos ya separados (en la base van separados por una línea en blanco). */
    public record BarberoDto(String id, String nombre, String nombreCorto, String cargo, String especialidad,
            String etiqueta, String foto, List<Short> dias, List<String> bio) {
        static BarberoDto de(Barbero b) {
            List<String> bio = b.getBio() == null ? List.of()
                    : java.util.Arrays.stream(b.getBio().split("\n\s*\n")).map(String::trim).filter(x -> !x.isEmpty()).toList();
            return new BarberoDto(b.getId(), b.getNombre(), b.getNombreCorto(), b.getCargo(), b.getEspecialidad(),
                    b.getEtiqueta(), b.getFoto(), b.getDias().stream().sorted().toList(), bio);
        }
    }

    public record ServicioDto(String id, String nombre, int minutos, BigDecimal precio, String detalle,
            boolean complemento, String foto) {
        static ServicioDto de(Servicio s) {
            return new ServicioDto(s.getId(), s.getNombre(), s.getMinutos(), s.getPrecio(), s.getDetalle(),
                    s.isComplemento(), s.getFoto());
        }
    }

    /** beneficios: lista ya separada (en la base se guardan con " · "). */
    public record ProductoDto(String id, String nombre, String categoria, String tamano, BigDecimal precio,
            String detalle, boolean disponible, int stock, String foto, String lema, String modoUso,
            List<String> beneficios, String composicion) {
        static ProductoDto de(Producto p) {
            List<String> beneficios = p.getBeneficios() == null || p.getBeneficios().isBlank()
                    ? List.of()
                    : java.util.Arrays.stream(p.getBeneficios().split("·")).map(String::trim).filter(x -> !x.isEmpty()).toList();
            return new ProductoDto(p.getId(), p.getNombre(), p.getCategoria(), p.getTamano(), p.getPrecio(),
                    p.getDetalle(), p.getStock() > 0, p.getStock(), p.getFoto(), p.getLema(), p.getModoUso(),
                    beneficios, p.getComposicion());
        }
    }

    private final BarberoRepository barberos;
    private final ServicioRepository servicios;
    private final ProductoRepository productos;
    private final HorarioLocalRepository horarios;

    public CatalogoApi(BarberoRepository barberos, ServicioRepository servicios, ProductoRepository productos,
            HorarioLocalRepository horarios) {
        this.barberos = barberos;
        this.servicios = servicios;
        this.productos = productos;
        this.horarios = horarios;
    }

    /** Días abiertos (ISO 1 = lunes). Un día que no aparece está cerrado. */
    @GetMapping("/horario")
    public List<HorarioDia> horario() {
        return horarios.findAllByOrderByDiaSemana().stream()
                .map(h -> new HorarioDia(h.getDiaSemana(), HH_MM.format(h.getAbre()), HH_MM.format(h.getCierra())))
                .toList();
    }

    @GetMapping("/barberos")
    public List<BarberoDto> barberos() {
        return barberos.activosConDias().stream().map(BarberoDto::de).toList();
    }

    @GetMapping("/barberos/{id}")
    public BarberoDto barbero(@PathVariable String id) {
        return barberos.findById(id).filter(Barbero::isActivo).map(BarberoDto::de)
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND, "Ese barbero no existe."));
    }

    @GetMapping("/servicios")
    public List<ServicioDto> servicios() {
        return servicios.findByActivoTrueOrderByOrden().stream().map(ServicioDto::de).toList();
    }

    @GetMapping("/productos")
    public List<ProductoDto> productos() {
        return productos.findByActivoTrueOrderByOrden().stream().map(ProductoDto::de).toList();
    }

    @GetMapping("/productos/{id}")
    public ProductoDto producto(@PathVariable String id) {
        return productos.findById(id).filter(Producto::isActivo).map(ProductoDto::de)
                .orElseThrow(() -> new ErrorAgenda(HttpStatus.NOT_FOUND, "Ese producto no existe."));
    }
}
