package pe.dadbarber.avisos;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.dadbarber.agenda.Reserva;
import pe.dadbarber.agenda.ReservaRepository;
import pe.dadbarber.config.ReglasBarberia;
import pe.dadbarber.pedidos.Pedido;
import pe.dadbarber.pedidos.PedidoRepository;

/** Avisos que ve el panel: los últimos, cuántos faltan leer y marcarlos como leídos. */
@Service
public class AvisosPanel {

    /**
     * Un aviso con lo necesario para abrir su cita o su pedido en el panel.
     * codigo = DB-… o PD-…; fecha = día de la cita (Lima; null en pedidos);
     * whatsapp = si llegó también al WhatsApp del local.
     */
    public record AvisoDto(UUID id, Aviso.Tipo tipo, String texto, OffsetDateTime creado, boolean leido,
            Aviso.WhatsApp whatsapp, String codigo, LocalDate fecha) {
    }

    public record Bandeja(long sinLeer, List<AvisoDto> avisos) {
    }

    private final AvisoRepository avisos;
    private final ReservaRepository reservas;
    private final PedidoRepository pedidos;
    private final ReglasBarberia reglas;
    private final Clock reloj;

    public AvisosPanel(AvisoRepository avisos, ReservaRepository reservas, PedidoRepository pedidos,
            ReglasBarberia reglas, Clock reloj) {
        this.avisos = avisos;
        this.reservas = reservas;
        this.pedidos = pedidos;
        this.reglas = reglas;
        this.reloj = reloj;
    }

    @Transactional(readOnly = true)
    public Bandeja bandeja(int limite) {
        List<Aviso> ultimos = avisos.findAllByOrderByCreadoDesc(PageRequest.of(0, Math.clamp(limite, 1, 50)));
        Map<UUID, Reserva> citas = reservas.findAllById(ultimos.stream().map(Aviso::getReservaId)
                        .filter(Objects::nonNull).toList())
                .stream().collect(Collectors.toMap(Reserva::getId, Function.identity()));
        Map<UUID, Pedido> porPedido = pedidos.findAllById(ultimos.stream().map(Aviso::getPedidoId)
                        .filter(Objects::nonNull).toList())
                .stream().collect(Collectors.toMap(Pedido::getId, Function.identity()));
        return new Bandeja(avisos.countByLeidoIsNull(), ultimos.stream()
                .map(a -> a.getPedidoId() != null ? aDto(a, porPedido.get(a.getPedidoId()))
                        : aDto(a, citas.get(a.getReservaId())))
                .toList());
    }

    @Transactional
    public void marcarLeidos() {
        avisos.marcarLeidos(reloj.instant());
    }

    AvisoDto aDto(Aviso a, Reserva r) {
        return new AvisoDto(a.getId(), a.getTipo(), a.getTexto(), enLima(a), a.getLeido() != null, a.getWhatsapp(),
                r == null ? null : r.getCodigo(),
                r == null ? null : r.getInicio().atZone(reglas.zonaHoraria()).toLocalDate());
    }

    AvisoDto aDto(Aviso a, Pedido p) {
        return new AvisoDto(a.getId(), a.getTipo(), a.getTexto(), enLima(a), a.getLeido() != null, a.getWhatsapp(),
                p == null ? null : p.getCodigo(), null);
    }

    private OffsetDateTime enLima(Aviso a) {
        return a.getCreado().atZone(reglas.zonaHoraria()).toOffsetDateTime();
    }
}
