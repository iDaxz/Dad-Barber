import type { Estado } from '../../lib/panel'
import { fechaLarga } from '../../lib/reserva'

/* Formatos y colores del panel (sin componentes). */

/** Colores del bloque en la agenda semanal, por estado. */
export const BLOQUE: Record<Estado, string> = {
  CONFIRMADA: 'border-l-[3px] border-tinta bg-tinta text-crema',
  LLEGO: 'border-l-[3px] border-nogal bg-roble text-tinta',
  COMPLETADA: 'border-l-[3px] border-tinta/30 bg-tinta/10 text-tinta/70',
  NO_ASISTIO: 'border-l-[3px] border-tinta/20 bg-transparent text-tinta/45 line-through',
  CANCELADA: 'border-l-[3px] border-tinta/20 bg-transparent text-tinta/45 line-through',
}

/** "Martes 17 de noviembre" con mayúscula inicial. */
export function fechaTitulo(f: string) {
  const t = fechaLarga(f)
  return t.charAt(0).toUpperCase() + t.slice(1)
}
