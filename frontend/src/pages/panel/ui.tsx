import { Check, ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import type { ApiError } from '../../lib/api'
import { hoyLima, sumarDias } from '../../lib/reserva'
import { ACCION_TEXTO, ESTADO_TEXTO, panelPost, pasoPrincipal, usePanel, type Cita, type Estado } from '../../lib/panel'

/* Piezas compartidas por Hoy, Agenda y el detalle de la cita. Panel claro (crema), tinta y roble. */

const CHIP: Record<Estado, string> = {
  CONFIRMADA: 'bg-tinta text-crema',
  LLEGO: 'bg-roble text-tinta',
  COMPLETADA: 'bg-tinta/8 text-tinta/70',
  NO_ASISTIO: 'bg-tinta/8 text-tinta/55 line-through decoration-tinta/40',
  CANCELADA: 'bg-tinta/8 text-tinta/55 line-through decoration-tinta/40',
}

export function EstadoChip({ estado }: { estado: Estado }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1 whitespace-nowrap px-2 text-xs font-semibold ${CHIP[estado]}`}>
      {estado === 'COMPLETADA' && <Check size={12} strokeWidth={2.5} aria-hidden />}
      {ESTADO_TEXTO[estado]}
    </span>
  )
}

/**
 * Botones para cambiar el estado: el paso principal destacado y el resto como texto.
 */
export function AccionesCita({ cita, compacto = false, onCambio }: { cita: Cita; compacto?: boolean; onCambio?: (c: Cita) => void }) {
  const { refrescar } = usePanel()
  const [enviando, setEnviando] = useState<Estado | null>(null)
  const [error, setError] = useState<string | null>(null)
  const principal = pasoPrincipal(cita)
  const otros = cita.siguientes.filter((e) => e !== principal)

  if (!cita.siguientes.length) return null

  const cambiar = async (estado: Estado) => {
    setEnviando(estado)
    setError(null)
    try {
      const nueva = await panelPost<Cita>(`/citas/${cita.codigo}/estado`, { estado })
      if (nueva) onCambio?.(nueva)
      refrescar()
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setEnviando(null)
    }
  }

  return (
    <div className={compacto ? 'flex flex-wrap items-center justify-end gap-x-3 gap-y-1' : 'space-y-3'}>
      <div className={`flex flex-wrap items-center gap-2 ${compacto ? 'justify-end' : ''}`}>
        {principal && (
          <button
            type="button"
            disabled={enviando !== null}
            onClick={(e) => {
              e.stopPropagation()
              void cambiar(principal)
            }}
            className="inline-flex min-h-10 items-center gap-2 bg-tinta px-4 text-sm font-semibold text-crema transition-colors hover:bg-nogal disabled:cursor-not-allowed disabled:opacity-40"
          >
            {enviando === principal && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
            {ACCION_TEXTO[principal]}
          </button>
        )}
        {!compacto &&
          otros.map((e) => (
            <button
              key={e}
              type="button"
              disabled={enviando !== null}
              onClick={() => void cambiar(e)}
              className="inline-flex min-h-10 items-center gap-2 border border-tinta/20 px-4 text-sm font-semibold text-tinta transition-colors hover:border-tinta disabled:cursor-not-allowed disabled:opacity-40"
            >
              {enviando === e && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
              {ACCION_TEXTO[e]}
            </button>
          ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-nogal">
          {error}
        </p>
      )}
    </div>
  )
}

export type BarberoFiltro = { id: string; nombreCorto: string }

export function FiltroBarberos({
  barberos,
  valor,
  onCambio,
}: {
  barberos: BarberoFiltro[]
  valor: string
  onCambio: (id: string) => void
}) {
  const opciones = [{ id: 'todos', nombreCorto: 'Todos' }, ...barberos]
  return (
    <div role="radiogroup" aria-label="Barbero" className="flex flex-wrap gap-1.5">
      {opciones.map((b) => (
        <button
          key={b.id}
          type="button"
          role="radio"
          aria-checked={valor === b.id}
          onClick={() => onCambio(b.id)}
          className={`min-h-9 px-3.5 text-sm font-semibold transition-colors ${
            valor === b.id ? 'bg-tinta text-crema' : 'border border-tinta/15 text-tinta/75 hover:border-tinta/50 hover:text-tinta'
          }`}
        >
          {b.nombreCorto}
        </button>
      ))}
    </div>
  )
}

/** Flechas para cambiar de día (o de semana, con paso = 7) y botón para volver a hoy. */
export function NavFecha({
  fecha,
  paso,
  onCambio,
  etiqueta,
}: {
  fecha: string
  paso: number
  onCambio: (f: string) => void
  etiqueta?: string
}) {
  const hoy = hoyLima()
  const anterior = paso === 7 ? 'Semana anterior' : 'Día anterior'
  const siguiente = paso === 7 ? 'Semana siguiente' : 'Día siguiente'
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={anterior}
        title={anterior}
        onClick={() => onCambio(sumarDias(fecha, -paso))}
        className="grid size-10 place-items-center border border-tinta/15 text-tinta hover:border-tinta"
      >
        <ChevronLeft size={18} aria-hidden />
      </button>
      <button
        type="button"
        aria-label={siguiente}
        title={siguiente}
        onClick={() => onCambio(sumarDias(fecha, paso))}
        className="grid size-10 place-items-center border border-tinta/15 text-tinta hover:border-tinta"
      >
        <ChevronRight size={18} aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => onCambio(hoy)}
        disabled={etiqueta === undefined ? fecha === hoy : false}
        className="ml-1 min-h-10 px-3 text-sm font-semibold text-tinta underline decoration-roble decoration-2 underline-offset-4 disabled:text-tinta/35 disabled:no-underline"
      >
        {etiqueta ?? 'Hoy'}
      </button>
    </div>
  )
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <p className="flex items-center gap-2 py-10 text-sm text-tinta/60" aria-live="polite">
      <LoaderCircle size={16} className="animate-spin" aria-hidden />
      {texto}
    </p>
  )
}

export function ErrorCarga({ error, reintentar }: { error: ApiError; reintentar: () => void }) {
  return (
    <div role="alert" className="border border-nogal/30 bg-nogal/5 p-5 text-tinta">
      <p>{error.message}</p>
      <button type="button" onClick={reintentar} className="mt-3 min-h-10 font-semibold underline decoration-roble decoration-2 underline-offset-4">
        Reintentar
      </button>
    </div>
  )
}
