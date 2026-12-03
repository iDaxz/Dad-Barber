-- Cuentas del panel de administración (Etapa 6).
-- Las contraseñas se guardan con BCrypt. Las cuentas se crean al arrancar la API con los datos
-- de backend/.env (PANEL_ADMIN_* y PANEL_DEMO_*); aquí no va ninguna contraseña.
-- ADMIN: todo el panel. DEMO: cuenta pública del portafolio, solo puede mirar.
create table usuario (
    id      uuid primary key,
    correo  text not null unique check (correo = lower(correo)),
    nombre  text not null,
    clave   text not null,
    rol     text not null check (rol in ('ADMIN', 'DEMO')),
    creado  timestamptz not null default now()
);
