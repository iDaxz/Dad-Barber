-- Fotos subidas desde el panel (por ahora, retratos de barberos). Se guardan en la base para no depender
-- del disco del servidor (en Render se borra en cada despliegue) ni de otra llave de Supabase.
-- El navegador ya las achica antes de subirlas: cada una pesa unos 100–300 KB.

create table foto_subida (
    id     uuid primary key,
    tipo   text not null check (tipo in ('image/jpeg', 'image/png', 'image/webp')),
    datos  bytea not null,
    creado timestamptz not null default now()
);
