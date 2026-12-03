// Datos de la barbería ficticia Dad Barber (docs/etapa-0/hoja-de-datos.md).
// En la Etapa 3 estos datos vendrán de la API de Spring Boot.

export type Barber = {
  id: string
  name: string
  firstName: string
  role: string
  specialty: string
  short: string
  /** 0 = domingo … 6 = sábado */
  workDays: number[]
  daysLabel: string
  photo: string
  photoAlt: string
}

export type Service = {
  id: string
  name: string
  minutes: number
  price: number
  detail: string
  photo: string
  photoAlt: string
  addOn?: boolean
}

export type Product = {
  id: string
  name: string
  category: 'Cabello' | 'Barba' | 'Afeitado' | 'Accesorios'
  size: string
  price: number
  detail: string
  photo?: string
  photoAlt?: string
}

export const SHOP = {
  name: 'Dad Barber',
  district: 'Barranco, Lima',
  mapUrl: 'https://www.openstreetmap.org/search?query=Barranco%2C+Lima',
  since: 2009,
  // Número de ejemplo: nunca se imprime, solo se usa en enlaces wa.me
  whatsapp: import.meta.env.VITE_WA_NUMBER ?? '51900000000',
}

/** Horario por día de la semana (0 = domingo). null = cerrado. */
export const HOURS: Record<number, { open: string; close: string } | null> = {
  0: null,
  1: { open: '10:00', close: '21:00' },
  2: { open: '10:00', close: '21:00' },
  3: { open: '10:00', close: '21:00' },
  4: { open: '10:00', close: '21:00' },
  5: { open: '10:00', close: '21:00' },
  6: { open: '09:00', close: '21:00' },
}

export const HOURS_TABLE = [
  { days: 'Lunes a viernes', hours: '10:00 – 21:00' },
  { days: 'Sábado', hours: '9:00 – 21:00' },
  { days: 'Domingo', hours: 'Cerrado' },
]

export const BARBERS: Barber[] = [
  {
    id: 'ernesto',
    name: 'Ernesto Quispe',
    firstName: 'Ernesto',
    role: 'Maestro y fundador',
    specialty: 'Afeitado con navaja y toalla caliente, cortes clásicos con tijera',
    short: 'Navaja y tijera',
    workDays: [1, 2, 3, 4, 5],
    daysLabel: 'Lunes a viernes',
    photo: '/img/barbero-ernesto.webp',
    photoAlt: 'Retrato de Ernesto, hombre mayor de barba blanca, sobre fondo negro',
  },
  {
    id: 'diego',
    name: 'Diego Quispe',
    firstName: 'Diego',
    role: 'Barbero',
    specialty: 'Degradados bajos, medios y altos, con acabado a navaja',
    short: 'Degradados',
    workDays: [1, 2, 3, 5, 6],
    daysLabel: 'Lunes a sábado, libre los jueves',
    photo: '/img/barbero-diego.webp',
    photoAlt: 'Retrato de Diego, con barba y polo oscuro',
  },
  {
    id: 'luis',
    name: 'Luis Arévalo',
    firstName: 'Luis',
    role: 'Barbero',
    specialty: 'Tijera en cabello largo y texturizado',
    short: 'Tijera y textura',
    workDays: [2, 3, 4, 5, 6],
    daysLabel: 'Martes a sábado',
    photo: '/img/barbero-luis.webp',
    photoAlt: 'Retrato de Luis, con barba y camisa negra',
  },
  {
    id: 'joaquin',
    name: 'Joaquín Mendoza',
    firstName: 'Joaquín',
    role: 'Barbero',
    specialty: 'Barba: perfilado, forma y mantenimiento',
    short: 'Barba',
    workDays: [1, 2, 4, 5, 6],
    daysLabel: 'Lunes a sábado, libre los miércoles',
    photo: '/img/barbero-joaquin.webp',
    photoAlt: 'Retrato de Joaquín, con barba y brazos cruzados',
  },
]

export const SERVICES: Service[] = [
  {
    id: 'corte-clasico',
    name: 'Corte clásico',
    minutes: 30,
    price: 35,
    detail: 'Tijera y máquina, lavado rápido y peinado con el producto que prefieras.',
    photo: '/img/servicio-corte.webp',
    photoAlt: 'Corte con tijera y peine',
  },
  {
    id: 'degradado',
    name: 'Degradado',
    minutes: 45,
    price: 40,
    detail: 'Bajo, medio o alto. Terminamos el contorno a navaja.',
    photo: '/img/servicio-degradado.webp',
    photoAlt: 'Barbero marcando un degradado',
  },
  {
    id: 'corte-y-barba',
    name: 'Corte y barba',
    minutes: 60,
    price: 58,
    detail: 'Corte clásico o degradado, más perfilado de barba con toalla caliente.',
    photo: '/img/servicio-corte-barba.webp',
    photoAlt: 'Barbero peinando a un cliente con barba',
  },
  {
    id: 'perfilado-barba',
    name: 'Perfilado de barba',
    minutes: 30,
    price: 27,
    detail: 'Forma, contorno a navaja y aceite al terminar.',
    photo: '/img/servicio-perfilado.webp',
    photoAlt: 'Contorno de barba con navaja',
  },
  {
    id: 'afeitado-navaja',
    name: 'Afeitado con navaja',
    minutes: 45,
    price: 39,
    detail: 'Toalla caliente, espuma a brocha y dos pasadas de navaja. Bálsamo al final.',
    photo: '/img/servicio-afeitado.webp',
    photoAlt: 'Navaja, brocha y jabón de afeitar',
  },
  {
    id: 'corte-infantil',
    name: 'Corte infantil',
    minutes: 30,
    price: 28,
    detail: 'Hasta 12 años. Un adulto se queda en el local.',
    photo: '/img/servicio-infantil.webp',
    photoAlt: 'Máquinas de corte ordenadas en un estante',
  },
  {
    id: 'lavado-masaje',
    name: 'Lavado y masaje capilar',
    minutes: 20,
    price: 15,
    detail: 'Se suma a cualquier corte. Shampoo y 10 minutos de masaje.',
    photo: '/img/servicio-lavado.webp',
    photoAlt: 'Fila de sillones de barbería con espejos',
    addOn: true,
  },
]

export const PRODUCTS: Product[] = [
  { id: 'pomada-mate', name: 'Pomada mate', category: 'Cabello', size: '100 g', price: 45, detail: 'Fijación media, sin brillo. Se lava con agua.', photo: '/img/producto-pomada-mate.webp', photoAlt: 'Manos abriendo un frasco de pomada' },
  { id: 'aceite-barba', name: 'Aceite para barba', category: 'Barba', size: '30 ml', price: 48, detail: 'Jojoba y argán. Tres gotas después de la ducha.', photo: '/img/producto-aceite-barba.webp', photoAlt: 'Gotero de aceite sobre la palma de una mano' },
  { id: 'peine-madera', name: 'Peine de madera', category: 'Accesorios', size: '18 cm', price: 22, detail: 'Diente ancho y fino. Para barba y cabello.' },
  { id: 'pomada-brillo', name: 'Pomada brillo', category: 'Cabello', size: '100 g', price: 42, detail: 'Base agua, fijación media y brillo alto.' },
  { id: 'polvo-texturizador', name: 'Polvo texturizador', category: 'Cabello', size: '20 g', price: 38, detail: 'Da volumen en la raíz. Se aplica en seco.' },
  { id: 'shampoo-diario', name: 'Shampoo diario', category: 'Cabello', size: '250 ml', price: 36, detail: 'Para lavado diario, aroma a cedro.' },
  { id: 'balsamo-barba', name: 'Bálsamo para barba', category: 'Barba', size: '60 g', price: 44, detail: 'Peina y fija la barba larga. Manteca de karité.', photo: '/img/producto-balsamo-barba.webp', photoAlt: 'Manos tomando bálsamo de una lata abierta' },
  { id: 'shampoo-barba', name: 'Shampoo para barba', category: 'Barba', size: '200 ml', price: 39, detail: 'Limpia sin resecar la piel debajo de la barba.' },
  { id: 'after-shave', name: 'Bálsamo after shave', category: 'Afeitado', size: '100 ml', price: 40, detail: 'Sin alcohol. Calma la piel después de la navaja.' },
]

export const PHOTO_CREDITS = [
  { file: 'hero-corte-barba', author: 'Video del inicio: Mixkit', url: 'https://mixkit.co/free-stock-video/barber-cutting-the-hair-of-a-bearded-man-43222/' },
  { file: 'historia-puerta', author: 'Ten', url: 'https://unsplash.com/photos/4y50IXfnaIo' },
  { file: 'ritual-toalla', author: 'Jonathan Cooper', url: 'https://unsplash.com/photos/Nh-A851W2ro' },
  { file: 'ritual-brocha', author: 'Gaman Alice', url: 'https://unsplash.com/photos/dqwMAIGOIQA' },
  { file: 'ritual-navaja', author: 'Antonio Reynoso', url: 'https://unsplash.com/photos/1Ig9rw7aC5g' },
  { file: 'ritual-balsamo', author: 'Tá Focando', url: 'https://unsplash.com/photos/1VTQaaI0HP8' },
  { file: 'barbero-ernesto', author: 'Omar Abozeid', url: 'https://unsplash.com/photos/xkct3wNsPC0' },
  { file: 'barbero-diego', author: 'mehdi pezhvak', url: 'https://unsplash.com/photos/43AUR3OGt3I' },
  { file: 'barbero-luis', author: 'Hanif Castle', url: 'https://unsplash.com/photos/JVH7q7lxyjY' },
  { file: 'barbero-joaquin', author: 'khaled elshamy', url: 'https://unsplash.com/photos/_Ty7VRTlzE8' },
  { file: 'servicio-corte', author: 'Nate Johnston', url: 'https://unsplash.com/photos/tgPrIYnW3g4' },
  { file: 'servicio-degradado', author: 'Mitchell Orr', url: 'https://unsplash.com/photos/X03HwElKqfM' },
  { file: 'servicio-corte-barba', author: 'Salah Regouane', url: 'https://unsplash.com/photos/8HkPnJhC5Ic' },
  { file: 'servicio-perfilado', author: 'Agustin Fernandez', url: 'https://unsplash.com/photos/1Pmp9uxK8X8' },
  { file: 'servicio-afeitado', author: 'Josh Sorenson', url: 'https://unsplash.com/photos/FvKpUZCbZ-s' },
  { file: 'servicio-infantil', author: 'Mustafa Sheikhmouss', url: 'https://unsplash.com/photos/MGUIxZy9R6A' },
  { file: 'servicio-lavado', author: 'Waves Barbershop', url: 'https://unsplash.com/photos/QmH_pfIuojQ' },
  { file: 'producto-pomada-mate', author: 'Apothecary 87', url: 'https://unsplash.com/photos/hivCY_lySUI' },
  { file: 'producto-aceite-barba', author: 'Christin Hume', url: 'https://unsplash.com/photos/0MoF-Fe0w0A' },
  { file: 'producto-balsamo-barba', author: 'Lance Reis', url: 'https://unsplash.com/photos/bJWoBbOv2gw' },
  { file: 'producto-peine-madera', author: 'Laura Luna', url: 'https://unsplash.com/photos/N4NUsU3D5Ag' },
  { file: 'producto-shampoo-barba', author: 'Sixteen Miles Out', url: 'https://unsplash.com/photos/3R6NdOhAMP8' },
  { file: 'producto-after-shave', author: 'Anna Khromova', url: 'https://unsplash.com/photos/-0HOlq0IdEU' },
]

export const soles = (n: number) => `S/ ${n}`

export const waLink = (text: string) =>
  `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`
