-- Dad Barber · esquema inicial (Etapa 3)
-- Las horas se guardan en timestamptz (UTC); la barbería opera en America/Lima.

create extension if not exists btree_gist;

-- Horario del local por día de la semana (ISO: 1 = lunes … 7 = domingo). Sin fila = cerrado.
create table horario_local (
    dia_semana smallint primary key check (dia_semana between 1 and 7),
    abre       time not null,
    cierra     time not null,
    check (abre < cierra)
);

create table barbero (
    id           text primary key,              -- slug: 'ernesto'
    nombre       text not null,
    nombre_corto text not null,
    cargo        text not null,
    especialidad text not null,
    etiqueta     text not null,                 -- 'Navaja y tijera'
    foto         text not null,
    orden        smallint not null,
    activo       boolean not null default true
);

-- Días que atiende cada barbero (ISO 1–7)
create table barbero_dia (
    barbero_id text not null references barbero (id) on delete cascade,
    dia_semana smallint not null check (dia_semana between 1 and 7),
    primary key (barbero_id, dia_semana)
);

create table servicio (
    id          text primary key,               -- slug: 'corte-clasico'
    nombre      text not null,
    minutos     smallint not null check (minutos > 0 and minutos % 5 = 0),
    precio      numeric(7, 2) not null check (precio >= 0),
    detalle     text not null,
    complemento boolean not null default false,  -- solo se reserva junto a otro servicio
    foto        text,
    orden       smallint not null,
    activo      boolean not null default true
);

create table producto (
    id        text primary key,
    nombre    text not null,
    categoria text not null check (categoria in ('Cabello', 'Barba', 'Afeitado', 'Accesorios')),
    tamano    text not null,
    precio    numeric(7, 2) not null check (precio >= 0),
    detalle   text not null,
    stock     integer not null default 0 check (stock >= 0),
    foto      text,
    orden     smallint not null,
    activo    boolean not null default true
);

-- Bloqueo temporal de una hora mientras el cliente completa sus datos (5 minutos).
create table bloqueo (
    token        uuid primary key,
    barbero_id   text not null references barbero (id),
    servicio_id  text not null references servicio (id),
    extra_id     text references servicio (id),
    inicio       timestamptz not null,
    fin          timestamptz not null,
    expira       timestamptz not null,
    creado       timestamptz not null default now(),
    check (inicio < fin)
);
create index bloqueo_barbero_inicio on bloqueo (barbero_id, inicio);

create table reserva (
    id          uuid primary key,
    codigo      text not null unique check (codigo ~ '^DB-[A-HJKMNP-Z2-9]{5}$'),
    barbero_id  text not null references barbero (id),
    servicio_id text not null references servicio (id),
    extra_id    text references servicio (id),
    inicio      timestamptz not null,
    fin         timestamptz not null,
    precio      numeric(7, 2) not null,
    cliente     text not null check (length(trim(cliente)) between 2 and 80),
    celular     text not null check (celular ~ '^9[0-9]{8}$'),
    correo      text,
    nota        text check (nota is null or length(nota) <= 300),
    estado      text not null default 'PENDIENTE'
                check (estado in ('PENDIENTE', 'CONFIRMADA', 'LLEGO', 'COMPLETADA', 'NO_ASISTIO', 'CANCELADA')),
    creado      timestamptz not null default now(),
    check (inicio < fin),
    -- La garantía final contra el doble agendamiento: un barbero no puede tener
    -- dos citas activas que se crucen, aunque dos personas confirmen a la vez.
    constraint reserva_sin_cruce exclude using gist (
        barbero_id with =,
        tstzrange(inicio, fin, '[)') with &&
    ) where (estado in ('PENDIENTE', 'CONFIRMADA', 'LLEGO'))
);
create index reserva_celular_inicio on reserva (celular, inicio);
create index reserva_barbero_inicio on reserva (barbero_id, inicio);
