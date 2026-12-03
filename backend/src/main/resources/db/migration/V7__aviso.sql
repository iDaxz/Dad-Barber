-- Avisos para el panel de administración (Etapa 6): uno por cada cita nueva.
-- "whatsapp" guarda si el aviso llegó también al WhatsApp del local (CallMeBot).
create table aviso (
    id          uuid primary key,
    tipo        text not null check (tipo in ('CITA_NUEVA')),
    reserva_id  uuid not null references reserva (id) on delete cascade,
    texto       text not null,
    creado      timestamptz not null default now(),
    leido       timestamptz,
    whatsapp    text not null default 'PENDIENTE'
                check (whatsapp in ('PENDIENTE', 'ENVIADO', 'FALLO', 'DESACTIVADO'))
);
create index aviso_sin_leer on aviso (creado desc) where leido is null;
