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
import pe.dadbarber.panel.PanelBarberos;
import pe.dadbarber.panel.PanelCatalogo;

/** Panel (Parte 2): barberos. Leer, agregar, editar y ordenar (solo ADMIN, ver config/Seguridad). */
@RestController
@RequestMapping("/api/panel/barberos")
public class PanelBarberosApi {

    private final PanelBarberos panel;

    public PanelBarberosApi(PanelBarberos panel) {
        this.panel = panel;
    }

    @GetMapping
    public List<PanelBarberos.BarberoPanel> barberos() {
        return panel.barberos();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PanelBarberos.BarberoPanel crear(@Valid @RequestBody PanelBarberos.FichaBarbero f) {
        return panel.crear(f);
    }

    @PutMapping("/{id}")
    public PanelBarberos.BarberoPanel editar(@PathVariable String id, @Valid @RequestBody PanelBarberos.FichaBarbero f) {
        return panel.editar(id, f);
    }

    @PutMapping("/orden")
    public List<PanelBarberos.BarberoPanel> ordenar(@Valid @RequestBody PanelCatalogo.NuevoOrden o) {
        return panel.ordenar(o.ids());
    }
}
