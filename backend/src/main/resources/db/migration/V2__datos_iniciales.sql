-- Datos aprobados en docs/etapa-0/hoja-de-datos.md (negocio ficticio).

insert into horario_local (dia_semana, abre, cierra) values
    (1, '10:00', '21:00'),
    (2, '10:00', '21:00'),
    (3, '10:00', '21:00'),
    (4, '10:00', '21:00'),
    (5, '10:00', '21:00'),
    (6, '09:00', '21:00');
-- Domingo (7) cerrado: sin fila.

insert into barbero (id, nombre, nombre_corto, cargo, especialidad, etiqueta, foto, orden) values
    ('ernesto', 'Ernesto Quispe',  'Ernesto', 'Maestro y fundador',
     'Afeitado con navaja y toalla caliente, cortes clásicos con tijera', 'Navaja y tijera', '/img/barbero-ernesto.webp', 1),
    ('diego',   'Diego Quispe',    'Diego',   'Barbero',
     'Degradados bajos, medios y altos, con acabado a navaja', 'Degradados', '/img/barbero-diego.webp', 2),
    ('luis',    'Luis Arévalo',    'Luis',    'Barbero',
     'Tijera en cabello largo y texturizado', 'Tijera y textura', '/img/barbero-luis.webp', 3),
    ('joaquin', 'Joaquín Mendoza', 'Joaquín', 'Barbero',
     'Barba: perfilado, forma y mantenimiento', 'Barba', '/img/barbero-joaquin.webp', 4);

insert into barbero_dia (barbero_id, dia_semana) values
    ('ernesto', 1), ('ernesto', 2), ('ernesto', 3), ('ernesto', 4), ('ernesto', 5),
    ('diego', 1), ('diego', 2), ('diego', 3), ('diego', 5), ('diego', 6),
    ('luis', 2), ('luis', 3), ('luis', 4), ('luis', 5), ('luis', 6),
    ('joaquin', 1), ('joaquin', 2), ('joaquin', 4), ('joaquin', 5), ('joaquin', 6);

insert into servicio (id, nombre, minutos, precio, detalle, complemento, foto, orden) values
    ('corte-clasico',   'Corte clásico',           30, 35, 'Tijera y máquina, lavado rápido y peinado con el producto que prefieras.', false, '/img/servicio-corte.webp', 1),
    ('degradado',       'Degradado',               45, 40, 'Bajo, medio o alto. Terminamos el contorno a navaja.', false, '/img/servicio-degradado.webp', 2),
    ('corte-y-barba',   'Corte y barba',           60, 58, 'Corte clásico o degradado, más perfilado de barba con toalla caliente.', false, '/img/servicio-corte-barba.webp', 3),
    ('perfilado-barba', 'Perfilado de barba',      30, 27, 'Forma, contorno a navaja y aceite al terminar.', false, '/img/servicio-perfilado.webp', 4),
    ('afeitado-navaja', 'Afeitado con navaja',     45, 39, 'Toalla caliente, espuma a brocha y dos pasadas de navaja. Bálsamo al final.', false, '/img/servicio-afeitado.webp', 5),
    ('corte-infantil',  'Corte infantil',          30, 28, 'Hasta 12 años. Un adulto se queda en el local.', false, '/img/servicio-infantil.webp', 6),
    ('lavado-masaje',   'Lavado y masaje capilar', 20, 15, 'Se suma a cualquier corte. Shampoo y 10 minutos de masaje.', true, '/img/servicio-lavado.webp', 7);

insert into producto (id, nombre, categoria, tamano, precio, detalle, stock, foto, orden) values
    ('pomada-mate',        'Pomada mate',         'Cabello',    '100 g',  45, 'Fijación media, sin brillo. Se lava con agua.', 24, '/img/producto-pomada-mate.webp', 1),
    ('aceite-barba',       'Aceite para barba',   'Barba',      '30 ml',  48, 'Jojoba y argán. Tres gotas después de la ducha.', 20, '/img/producto-aceite-barba.webp', 2),
    ('peine-madera',       'Peine de madera',     'Accesorios', '18 cm',  22, 'Diente ancho y fino. Para barba y cabello.', 40, null, 3),
    ('pomada-brillo',      'Pomada brillo',       'Cabello',    '100 g',  42, 'Base agua, fijación media y brillo alto.', 18, null, 4),
    ('polvo-texturizador', 'Polvo texturizador',  'Cabello',    '20 g',   38, 'Da volumen en la raíz. Se aplica en seco.', 15, null, 5),
    ('shampoo-diario',     'Shampoo diario',      'Cabello',    '250 ml', 36, 'Para lavado diario, aroma a cedro.', 30, null, 6),
    ('balsamo-barba',      'Bálsamo para barba',  'Barba',      '60 g',   44, 'Peina y fija la barba larga. Manteca de karité.', 12, null, 7),
    ('shampoo-barba',      'Shampoo para barba',  'Barba',      '200 ml', 39, 'Limpia sin resecar la piel debajo de la barba.', 16, null, 8),
    ('after-shave',        'Bálsamo after shave', 'Afeitado',   '100 ml', 40, 'Sin alcohol. Calma la piel después de la navaja.', 14, null, 9);
