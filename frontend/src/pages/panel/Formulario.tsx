import { ArrowDown, ArrowUp, Check, ImageOff, LoaderCircle } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import type { ApiError } from '../../lib/api'

/* Piezas de formulario del panel (Servicios y Productos): campos, interruptor, fotos, orden y pie con Guardar. */

const CONTROL =
  'w-full border border-tinta/20 bg-white/60 px-3.5 text-[1rem] text-tinta outline-none transition-colors placeholder:text-tinta/35 focus:border-tinta focus:bg-white disabled:cursor-not-allowed disabled:bg-transparent disabled:text-tinta/60 aria-[invalid=true]:border-nogal'

export function Campo({
  etiqueta,
  ayuda,
  error,
  children,
  className = '',
}: {
  etiqueta: string
  ayuda?: string
  error?: string
  /** Recibe el id del control y el de su ayuda/error para enlazarlos */
  children: (ids: { id: string; describe?: string; invalido: boolean }) => ReactNode
  className?: string
}) {
  const id = useId()
  const nota = `${id}-nota`
  const hayNota = Boolean(error || ayuda)
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold text-tinta">
        {etiqueta}
      </label>
      <div className="mt-1.5">{children({ id, describe: hayNota ? nota : undefined, invalido: Boolean(error) })}</div>
      {error ? (
        <p id={nota} className="mt-1.5 text-sm font-semibold text-nogal">
          {error}
        </p>
      ) : (
        ayuda && (
          <p id={nota} className="mt-1.5 text-sm text-tinta/55">
            {ayuda}
          </p>
        )
      )}
    </div>
  )
}

export function Entrada({
  ids,
  ...props
}: { ids: { id: string; describe?: string; invalido: boolean } } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      id={ids.id}
      aria-describedby={ids.describe}
      aria-invalid={ids.invalido}
      {...props}
      className={`${CONTROL} min-h-11 ${props.className ?? ''}`}
    />
  )
}

export function Area({
  ids,
  ...props
}: { ids: { id: string; describe?: string; invalido: boolean } } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      id={ids.id}
      aria-describedby={ids.describe}
      aria-invalid={ids.invalido}
      rows={3}
      {...props}
      className={`${CONTROL} resize-y py-2.5 leading-relaxed ${props.className ?? ''}`}
    />
  )
}

/** Interruptor de sí/no con su explicación al lado. */
export function Interruptor({
  activo,
  onCambio,
  titulo,
  texto,
  disabled,
}: {
  activo: boolean
  onCambio: (v: boolean) => void
  titulo: string
  texto: string
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-5 py-4">
      <div>
        <p id={id} className="font-semibold">
          {titulo}
        </p>
        <p className="mt-0.5 text-sm text-tinta/60">{texto}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-labelledby={id}
        disabled={disabled}
        onClick={() => onCambio(!activo)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${activo ? 'bg-tinta' : 'bg-tinta/20'}`}
      >
        <span
          aria-hidden
          className={`absolute top-1 grid size-5 place-items-center bg-crema transition-transform duration-200 ease-out ${activo ? 'translate-x-6' : 'translate-x-1'}`}
        >
          {activo && <Check size={12} strokeWidth={3} className="text-tinta" />}
        </span>
      </button>
    </div>
  )
}

/** Cuadrícula para elegir una foto de las que ya tiene la web, o ninguna. */
export function SelectorFoto({
  fotos,
  valor,
  onCambio,
  disabled,
  error,
  sinFotoTexto,
}: {
  fotos: { src: string; nombre: string }[]
  valor: string
  onCambio: (src: string) => void
  disabled?: boolean
  error?: string
  sinFotoTexto: string
}) {
  const id = useId()
  const opciones = [{ src: '', nombre: 'Sin foto' }, ...fotos]
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-semibold">Foto</legend>
      <p className="mt-0.5 text-sm text-tinta/55">{sinFotoTexto}</p>
      <div role="radiogroup" aria-describedby={error ? `${id}-e` : undefined} className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {opciones.map((f) => {
          const elegida = valor === f.src
          return (
            <button
              key={f.src || 'ninguna'}
              type="button"
              role="radio"
              aria-checked={elegida}
              aria-label={f.nombre}
              title={f.nombre}
              onClick={() => onCambio(f.src)}
              className={`relative aspect-[4/3] overflow-hidden bg-tinta/5 outline-offset-2 transition-[outline-color] disabled:cursor-not-allowed ${
                elegida ? 'outline outline-2 outline-tinta' : 'outline outline-1 outline-tinta/10 hover:outline-tinta/40'
              }`}
            >
              {f.src ? (
                <img src={f.src} alt="" loading="lazy" className="size-full object-cover" />
              ) : (
                <span className="flex size-full flex-col items-center justify-center gap-1 text-xs text-tinta/55">
                  <ImageOff size={18} aria-hidden />
                  Sin foto
                </span>
              )}
              {elegida && (
                <span aria-hidden className="absolute right-1 top-1 grid size-5 place-items-center bg-tinta text-crema">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      {error && (
        <p id={`${id}-e`} className="mt-1.5 text-sm font-semibold text-nogal">
          {error}
        </p>
      )}
    </fieldset>
  )
}

/** Flechas para subir o bajar un elemento de la lista. */
export function Flechas({
  nombre,
  primero,
  ultimo,
  onMover,
  disabled,
}: {
  nombre: string
  primero: boolean
  ultimo: boolean
  onMover: (paso: -1 | 1) => void
  disabled?: boolean
}) {
  const clase =
    'grid size-9 place-items-center text-tinta/60 transition-colors hover:bg-tinta/5 hover:text-tinta disabled:pointer-events-none disabled:opacity-25'
  return (
    <div className="flex flex-col">
      <button type="button" aria-label={`Subir ${nombre}`} title="Subir" disabled={disabled || primero} onClick={() => onMover(-1)} className={clase}>
        <ArrowUp size={16} aria-hidden />
      </button>
      <button type="button" aria-label={`Bajar ${nombre}`} title="Bajar" disabled={disabled || ultimo} onClick={() => onMover(1)} className={clase}>
        <ArrowDown size={16} aria-hidden />
      </button>
    </div>
  )
}

/**
 * Estado de un formulario de edición: valores, si hubo cambios, errores por campo y guardado.
 * Cerrar con cambios sin guardar pide confirmación en el pie (sin ventanas del navegador).
 */
export function useEdicion<F>(inicial: F, guardarEn: (f: F) => Promise<unknown>, onListo: () => void) {
  const [f, setF] = useState(inicial)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const cambiado = JSON.stringify(f) !== JSON.stringify(inicial)

  const poner = <K extends keyof F>(k: K, v: F[K]) => {
    setF((x) => ({ ...x, [k]: v }))
    setConfirmarSalida(false)
    if (errores[k as string]) setErrores(({ [k as string]: _, ...resto }) => resto)
  }

  const guardar = async () => {
    setGuardando(true)
    setError(null)
    try {
      await guardarEn(f)
      onListo()
    } catch (e) {
      const err = e as ApiError
      setErrores(err.campos ?? {})
      setError(Object.keys(err.campos ?? {}).length ? 'Revisa los datos marcados.' : err.message)
    } finally {
      setGuardando(false)
    }
  }

  /** true si se puede cerrar ya; si hay cambios, la primera vez muestra el aviso. */
  const intentarCerrar = () => {
    if (!cambiado || confirmarSalida || guardando) return !guardando
    setConfirmarSalida(true)
    return false
  }

  return { f, poner, errores, error, guardando, cambiado, guardar, intentarCerrar, confirmarSalida, setConfirmarSalida }
}

/** Pie de la ventana de edición: Guardar, o el aviso de cambios sin guardar. */
export function PieEdicion({
  nuevo,
  cambiado,
  guardando,
  error,
  confirmarSalida,
  onGuardar,
  onSeguir,
  onDescartar,
  onCerrar,
}: {
  nuevo: boolean
  cambiado: boolean
  guardando: boolean
  error: string | null
  confirmarSalida: boolean
  onGuardar: () => void
  onSeguir: () => void
  onDescartar: () => void
  onCerrar: () => void
}) {
  if (confirmarSalida) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">Tienes cambios sin guardar.</p>
        <div className="flex gap-2">
          <button type="button" onClick={onDescartar} className="min-h-11 border border-tinta/20 px-4 text-sm font-semibold hover:border-tinta">
            Descartar
          </button>
          <button type="button" onClick={onSeguir} className="min-h-11 bg-tinta px-5 text-sm font-semibold text-crema hover:bg-nogal">
            Seguir editando
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p role={error ? 'alert' : undefined} className={`text-sm ${error ? 'font-semibold text-nogal' : 'text-tinta/55'}`}>
        {error ?? (cambiado ? 'Los cambios se ven en la web al guardar.' : nuevo ? '' : 'Sin cambios.')}
      </p>
      <div className="ml-auto flex gap-2">
        <button type="button" onClick={onCerrar} className="min-h-11 px-4 text-sm font-semibold text-tinta/70 hover:text-tinta">
          Cancelar
        </button>
        <button
          type="submit"
          form="form-edicion"
          disabled={guardando || (!cambiado && !nuevo)}
          onClick={(e) => {
            e.preventDefault()
            onGuardar()
          }}
          className="inline-flex min-h-11 items-center gap-2 bg-tinta px-6 text-sm font-semibold text-crema transition-colors hover:bg-nogal disabled:cursor-not-allowed disabled:opacity-40"
        >
          {guardando && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
          {nuevo ? 'Agregar' : 'Guardar cambios'}
        </button>
      </div>
    </div>
  )
}

/** "35,50" o "35.5" → 35.5; vacío → NaN (lo marca el servidor). */
export const aNumero = (t: string) => (t.trim() === '' ? NaN : Number(t.replace(',', '.').trim()))
