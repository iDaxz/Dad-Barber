/*
 * Fotos que ya están en la web (frontend/public/img) y se pueden elegir en el panel.
 * Al agregar una foto nueva a esa carpeta, súmala aquí.
 */

const f = (archivo: string, nombre: string) => ({ src: `/img/${archivo}`, nombre })

export const FOTOS_SERVICIO = [
  f('servicio-corte.webp', 'Corte'),
  f('servicio-degradado.webp', 'Degradado'),
  f('servicio-corte-barba.webp', 'Corte y barba'),
  f('servicio-perfilado.webp', 'Perfilado de barba'),
  f('servicio-afeitado.webp', 'Afeitado'),
  f('servicio-infantil.webp', 'Corte infantil'),
  f('servicio-lavado.webp', 'Lavado'),
  f('ritual-toalla.webp', 'Toalla caliente'),
  f('ritual-brocha.webp', 'Brocha'),
  f('ritual-navaja.webp', 'Navaja'),
  f('ritual-balsamo.webp', 'Bálsamo'),
]

export const FOTOS_BARBERO = [
  f('barbero-ernesto.webp', 'Ernesto'),
  f('barbero-diego.webp', 'Diego'),
  f('barbero-luis.webp', 'Luis'),
  f('barbero-joaquin.webp', 'Joaquín'),
]

export const FOTOS_PRODUCTO = [
  f('producto-pomada-mate.webp', 'Pomada mate'),
  f('producto-aceite-barba.webp', 'Aceite para barba'),
  f('producto-peine-madera.webp', 'Peine de madera'),
  f('producto-balsamo-barba.webp', 'Bálsamo para barba'),
  f('producto-shampoo-barba.webp', 'Shampoo para barba'),
  f('producto-after-shave.webp', 'After shave'),
]
