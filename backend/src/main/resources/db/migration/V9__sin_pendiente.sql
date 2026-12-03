-- Una cita reservada ya cuenta como confirmada: se quita el estado PENDIENTE.
update reserva set estado = 'CONFIRMADA' where estado = 'PENDIENTE';

alter table reserva alter column estado set default 'CONFIRMADA';

alter table reserva drop constraint reserva_estado_check;
alter table reserva add constraint reserva_estado_check
    check (estado in ('CONFIRMADA', 'LLEGO', 'COMPLETADA', 'NO_ASISTIO', 'CANCELADA'));

-- Misma garantía contra el doble agendamiento, ahora con los estados activos que quedan
alter table reserva drop constraint reserva_sin_cruce;
alter table reserva add constraint reserva_sin_cruce exclude using gist (
    barbero_id with =,
    tstzrange(inicio, fin, '[)') with &&
) where (estado in ('CONFIRMADA', 'LLEGO'));
