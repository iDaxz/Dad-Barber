package pe.dadbarber.web;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.dadbarber.panel.PanelResumen;

/** Panel: resumen del período (solo ADMIN, ver config/Seguridad). */
@RestController
@RequestMapping("/api/panel/resumen")
public class PanelResumenApi {

    private final PanelResumen resumen;

    public PanelResumenApi(PanelResumen resumen) {
        this.resumen = resumen;
    }

    /** periodo: semana, mes o mes-pasado. */
    @GetMapping
    public PanelResumen.Resumen resumen(@RequestParam(defaultValue = "semana") String periodo) {
        return resumen.de(PanelResumen.Periodo.de(periodo));
    }
}
