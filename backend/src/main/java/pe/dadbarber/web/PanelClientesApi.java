package pe.dadbarber.web;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.dadbarber.panel.PanelClientes;

/** Panel (Parte 2): clientes, armados a partir de sus citas. Solo lectura (solo ADMIN, ver config/Seguridad). */
@RestController
@RequestMapping("/api/panel/clientes")
public class PanelClientesApi {

    private final PanelClientes clientes;

    public PanelClientesApi(PanelClientes clientes) {
        this.clientes = clientes;
    }

    @GetMapping
    public List<PanelClientes.ClienteResumen> clientes() {
        return clientes.clientes();
    }

    @GetMapping("/{celular}")
    public PanelClientes.ClienteFicha ficha(@PathVariable String celular) {
        return clientes.ficha(celular.replaceAll("\\D", ""));
    }
}
