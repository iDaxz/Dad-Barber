import { BARBERS, HOURS, type Barber } from '../data/shop'

// Disponibilidad simulada para la maqueta (Etapa 1).
// En la Etapa 5 la reemplaza GET /api/disponibilidad desde Spring Boot.

export type Slot = { time: string; iso: string }
export type BarberDay = { barber: Barber; slots: Slot[] }
export type AgendaDay = {
  date: Date
  isToday: boolean
  label: string
  columns: BarberDay[]
}

const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
const fmt = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`

/** Pseudoaleatorio estable por día y barbero, para que la maqueta no cambie al recargar. */
function seeded(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function freeSlots(barber: Barber, date: Date, fromMinute: number): Slot[] {
  const hours = HOURS[date.getDay()]
  if (!hours || !barber.workDays.includes(date.getDay())) return []
  const open = toMinutes(hours.open)
  const close = toMinutes(hours.close) - 30
  const start = Math.max(open, Math.ceil(fromMinute / 15) * 15)
  const daySeed = date.getFullYear() * 1000 + date.getMonth() * 40 + date.getDate()
  const rand = seeded(daySeed * 7 + barber.id.length * 131 + barber.id.charCodeAt(0))
  const slots: Slot[] = []
  for (let m = start; m <= close && slots.length < 3; m += 15) {
    // ~70 % de los bloques ya están tomados: así se ve una barbería con movimiento
    if (rand() < 0.7) continue
    const d = new Date(date)
    d.setHours(Math.floor(m / 60), m % 60, 0, 0)
    slots.push({ time: fmt(m), iso: d.toISOString() })
    m += 30 // tras una hora libre, el siguiente hueco cae más adelante
  }
  return slots
}

function label(date: Date, isToday: boolean) {
  const base = `${DAY_NAMES[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]}`
  return isToday ? `Hoy, ${base}` : base.charAt(0).toUpperCase() + base.slice(1)
}

/** La agenda de hoy; si hoy ya cerró o es domingo, la del próximo día abierto. */
export function nextAgenda(now = new Date()): AgendaDay {
  for (let offset = 0; offset < 7; offset++) {
    const date = new Date(now)
    date.setDate(now.getDate() + offset)
    date.setHours(0, 0, 0, 0)
    const isToday = offset === 0
    // Anticipación mínima de 1 hora
    const from = isToday ? now.getHours() * 60 + now.getMinutes() + 60 : 0
    const columns = BARBERS.map((barber) => ({ barber, slots: freeSlots(barber, date, from) }))
    if (columns.some((c) => c.slots.length > 0)) {
      return { date, isToday, label: label(date, isToday), columns }
    }
  }
  const date = new Date(now)
  return { date, isToday: true, label: label(date, true), columns: BARBERS.map((barber) => ({ barber, slots: [] })) }
}
