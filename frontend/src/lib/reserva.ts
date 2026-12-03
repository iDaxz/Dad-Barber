import { SHOP } from '../data/shop'
import type { ApiTicket } from './api'

/* Fechas como texto "AAAA-MM-DD" (día de Lima), sin pasar por la zona del navegador. */

const DIAS = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const aUTC = (f: string) => {
  const [y, m, d] = f.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** Hoy en Lima, "AAAA-MM-DD". */
export const hoyLima = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date())

export function sumarDias(f: string, n: number) {
  const d = aUTC(f)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** ISO: 1 = lunes … 7 = domingo */
export function diaSemana(f: string) {
  const w = aUTC(f).getUTCDay()
  return w === 0 ? 7 : w
}

export const nombreDia = (f: string) => DIAS[diaSemana(f)]
export const nombreMes = (f: string) => MESES[Number(f.slice(5, 7)) - 1]
export const numeroDia = (f: string) => Number(f.slice(8, 10))

/** "Sábado 14 de noviembre" */
export function fechaLarga(f: string) {
  const dia = nombreDia(f)
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${numeroDia(f)} de ${nombreMes(f)}`
}

/** "sábado 14" */
export const fechaCorta = (f: string) => `${nombreDia(f)} ${numeroDia(f)}`

/** "2026-11-14T16:30:00-05:00" → { fecha: "2026-11-14", hora: "16:30" } (la API ya responde en hora de Lima). */
export const partes = (iso: string) => ({ fecha: iso.slice(0, 10), hora: iso.slice(11, 16) })

const aMinutos = (h: string) => {
  const [a, b] = h.split(':').map(Number)
  return a * 60 + b
}

/** Las n horas más cercanas a la que se perdió. */
export function cercanas(horas: string[], a: string, n = 3) {
  const m = aMinutos(a)
  return [...horas]
    .filter((h) => h !== a)
    .sort((x, y) => Math.abs(aMinutos(x) - m) - Math.abs(aMinutos(y) - m))
    .slice(0, n)
    .sort((x, y) => aMinutos(x) - aMinutos(y))
}

export const franja = (h: string) => (aMinutos(h) < 12 * 60 ? 'Mañana' : aMinutos(h) < 18 * 60 ? 'Tarde' : 'Noche')

/** Etiqueta corta del día en la tira: "Hoy", "Mañana", "Vie" */
export function diaChip(f: string, hoy: string) {
  if (f === hoy) return 'Hoy'
  if (f === sumarDias(hoy, 1)) return 'Mañana'
  const d = nombreDia(f).slice(0, 3)
  return d.charAt(0).toUpperCase() + d.slice(1)
}

/** "5:00" */
export function reloj(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const servicioTexto = (t: ApiTicket) => (t.extra ? `${t.servicio} + ${t.extra.toLowerCase()}` : t.servicio)

/* ---------- Agregar al calendario (.ics) ---------- */

const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')

export function descargarCalendario(t: ApiTicket, barberoCorto: string) {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dad Barber//Reservas//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${t.codigo}@dadbarber`,
    `DTSTAMP:${utc(new Date().toISOString())}`,
    `DTSTART:${utc(t.inicio)}`,
    `DTEND:${utc(t.fin)}`,
    `SUMMARY:${esc(`${servicioTexto(t)} con ${barberoCorto} · ${SHOP.name}`)}`,
    `LOCATION:${esc(`${SHOP.name}, ${SHOP.district}`)}`,
    `DESCRIPTION:${esc(`Código ${t.codigo}. Muestra este código al llegar. Tienes 10 minutos de tolerancia.`)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Tu cita en Dad Barber',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `cita-${t.codigo}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
