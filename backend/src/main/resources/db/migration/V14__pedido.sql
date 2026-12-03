-- Pedidos de productos. El cliente deja su nombre y celular en la ficha del producto, el pedido se guarda
-- con un código (PD-4K7Q2) y luego se abre WhatsApp con ese código para coordinar el pago y el recojo.
-- Un pedido = un producto (así funciona la ficha). Nombre, tamaño y precio se copian al momento del pedido,
-- para que el historial no cambie si después se edita el producto.
--
-- Estados: NUEVO → SEPARADO → ENTREGADO, o CANCELADO por el camino.
-- El stock baja al separar (o al entregar directo) y vuelve si se cancela un pedido ya separado.

create table pedido (
    id          uuid primary key,
    codigo      text not null unique check (codigo ~ '^PD-[A-HJKMNP-Z2-9]{5}$'),
    producto_id text not null references producto (id),
    producto    text not null,
    precio      numeric(7, 2) not null check (precio >= 0),
    cantidad    smallint not null check (cantidad between 1 and 10),
    cliente     text not null check (length(trim(cliente)) between 2 and 80),
    celular     text not null check (celular ~ '^9[0-9]{8}$'),
    estado      text not null default 'NUEVO'
                check (estado in ('NUEVO', 'SEPARADO', 'ENTREGADO', 'CANCELADO')),
    creado      timestamptz not null default now(),
    cambiado    timestamptz
);
create index pedido_creado on pedido (creado desc);
create index pedido_celular on pedido (celular, creado desc);

-- Los avisos del panel ahora pueden ser de una cita o de un pedido (uno de los dos, nunca ambos)
alter table aviso alter column reserva_id drop not null;
alter table aviso add column pedido_id uuid references pedido (id) on delete cascade;
alter table aviso drop constraint aviso_tipo_check;
alter table aviso add constraint aviso_tipo_check check (tipo in ('CITA_NUEVA', 'PEDIDO_NUEVO'));
alter table aviso add constraint aviso_un_origen check ((reserva_id is null) <> (pedido_id is null));
