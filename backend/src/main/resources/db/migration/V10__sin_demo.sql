-- Sin cuenta demo: el panel lo usa solo el dueño (ADMIN). Se borra la cuenta DEMO si existía.
delete from usuario where rol = 'DEMO';
alter table usuario drop constraint if exists usuario_rol_check;
alter table usuario add constraint usuario_rol_check check (rol in ('ADMIN'));
