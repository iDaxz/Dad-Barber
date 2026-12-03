package pe.dadbarber.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalTime;

/** Horario del local para un día de la semana (ISO 1–7). Un día sin fila está cerrado. */
@Entity
@Table(name = "horario_local")
public class HorarioLocal {

    @Id
    @Column(name = "dia_semana")
    private short diaSemana;
    private LocalTime abre;
    private LocalTime cierra;

    protected HorarioLocal() {
    }

    public short getDiaSemana() { return diaSemana; }
    public LocalTime getAbre() { return abre; }
    public LocalTime getCierra() { return cierra; }
}
