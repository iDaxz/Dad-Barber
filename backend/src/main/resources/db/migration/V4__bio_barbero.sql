-- Biografía de cada barbero para la página Barberos. Párrafos separados por una línea en blanco.
-- Negocio ficticio: textos para revisión del usuario.

alter table barbero add column bio text not null default '';

update barbero set bio =
'Ernesto aprendió el oficio en una barbería antigua del Centro de Lima, barriendo pelo y afilando navajas antes de atender a su primer cliente.

En 2009 abrió Dad Barber en Barranco con un solo sillón. Su especialidad es el afeitado con navaja y toalla caliente, y el corte clásico con tijera, hecho sin apuro.

En el local le dicen "Dad": formó a Diego, Luis y Joaquín, y todavía revisa cada navaja antes de abrir.'
where id = 'ernesto';

update barbero set bio =
'Diego llegó a Dad Barber como aprendiz de Ernesto y hoy es el de los degradados: bajos, medios y altos, con el contorno terminado a navaja.

Trabaja con máquina y peine, cuida cada transición y te muestra la nuca con el espejo antes de quitarte la capa.'
where id = 'diego';

update barbero set bio =
'Luis es el de la tijera. Si tienes el cabello largo o con textura y quieres un cambio sin perder largo, es con él.

Corta en seco o en mojado según tu pelo, y te explica cómo peinarlo en casa con el producto justo.'
where id = 'luis';

update barbero set bio =
'Joaquín se encarga de la barba: perfilado, forma y mantenimiento.

Empieza con toalla caliente, define el contorno a navaja y termina con aceite. Si te estás dejando la barba, te dice cada cuánto volver para que crezca pareja.'
where id = 'joaquin';
