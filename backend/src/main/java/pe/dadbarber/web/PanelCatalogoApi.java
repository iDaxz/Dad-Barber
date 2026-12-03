package pe.dadbarber.web;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.dadbarber.panel.PanelCatalogo;

/**
 * Panel (Parte 2): servicios y productos. Leer, agregar, editar y ordenar (solo ADMIN, ver config/Seguridad).
 */
@RestController
@RequestMapping("/api/panel")
public class PanelCatalogoApi {

    private final PanelCatalogo catalogo;

    public PanelCatalogoApi(PanelCatalogo catalogo) {
        this.catalogo = catalogo;
    }

    @GetMapping("/servicios")
    public List<PanelCatalogo.ServicioPanel> servicios() {
        return catalogo.servicios();
    }

    @PostMapping("/servicios")
    @ResponseStatus(HttpStatus.CREATED)
    public PanelCatalogo.ServicioPanel crearServicio(@Valid @RequestBody PanelCatalogo.FichaServicio f) {
        return catalogo.crearServicio(f);
    }

    @PutMapping("/servicios/{id}")
    public PanelCatalogo.ServicioPanel editarServicio(@PathVariable String id,
            @Valid @RequestBody PanelCatalogo.FichaServicio f) {
        return catalogo.editarServicio(id, f);
    }

    @PutMapping("/servicios/orden")
    public List<PanelCatalogo.ServicioPanel> ordenarServicios(@Valid @RequestBody PanelCatalogo.NuevoOrden o) {
        return catalogo.ordenarServicios(o.ids());
    }

    @GetMapping("/productos")
    public List<PanelCatalogo.ProductoPanel> productos() {
        return catalogo.productos();
    }

    @PostMapping("/productos")
    @ResponseStatus(HttpStatus.CREATED)
    public PanelCatalogo.ProductoPanel crearProducto(@Valid @RequestBody PanelCatalogo.FichaProducto f) {
        return catalogo.crearProducto(f);
    }

    @PutMapping("/productos/{id}")
    public PanelCatalogo.ProductoPanel editarProducto(@PathVariable String id,
            @Valid @RequestBody PanelCatalogo.FichaProducto f) {
        return catalogo.editarProducto(id, f);
    }

    @PutMapping("/productos/orden")
    public List<PanelCatalogo.ProductoPanel> ordenarProductos(@Valid @RequestBody PanelCatalogo.NuevoOrden o) {
        return catalogo.ordenarProductos(o.ids());
    }
}
