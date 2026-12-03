import { ArrowLeft, ArrowRight, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { diasTexto, type ApiError } from '../../lib/api'
import { panelPut, usePanel, usePanelGet, type BarberoPanel } from '../../lib/panel'
import { diaSemana, hoyLima } from '../../lib/reserva'
import { Cargando, ErrorCarga } from './ui'

/*
 * Barberos: el equipo como fichas con su retrato, en el orden de la web y de Reservar.
 * Cada ficha dice qué días atiende y cuántas citas tiene hoy; al tocarla se abre su perfil
 * (BarberoEditor) con la vista previa de cómo sale en la web.
 */

export const DIAS = [
  { n: 1, letra: 'L', nombre: 'lunes' },
  { n: 2, letra: 'M', nombre: 'martes' },
  { n: 3, letra: 'M', nombre: 'miércoles' },
  { n: 4, letra: 'J', nombre: 'jueves' },
  { n: 5, letra: 'V', nombre: 'viernes' },
  { n: 6, letra: 'S', nombre: 'sábado' },
  { n: 7, letra: 'D', nombre: 'domingo' },
]

export default function Barberos() {
  const { version, refrescar } = usePanel()
  const datos = usePanelGet<BarberoPanel[]>('/barberos', version)
  const [lista, setLista] = useState<BarberoPanel[] | null>(null)
  const [errorOrden, setErrorOrden] = useState<string | null>(null)
  const [ordenando, setOrdenando] = useState(false)
  const hoy = diaSemana(hoyLima()) || 7

  useEffect(() => {
    if (datos.datos) setLista(datos.datos)
  }, [datos.datos])

  const mover = async (i: number, paso: -1 | 1) => {
    if (!lista) return
    const nueva = [...lista]
    ;[nueva[i], nueva[i + paso]] = [nueva[i + paso], nueva[i]]
    const antes = lista
    setLista(nueva)
    setErrorOrden(null)
    setOrdenando(true)
    try {
      await panelPut('/barberos/orden', { ids: nueva.map((b) => b.id) })
      refrescar()
    } catch (e) {
      setLista(antes)
      setErrorOrden((e as ApiError).message)
    } finally {
      setOrdenando(false)
    }
  }

  const atendiendo = lista?.filter((b) => b.activo).length ?? 0
  const citasHoy = lista?.reduce((s, b) => s + b.citasHoy, 0) ?? 0

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">Barberos</h1>
          <p className="mt-2 text-tinta/65">
            {lista
              ? `${atendiendo} en el equipo${lista.length > atendiendo ? ` y ${lista.length - atendiendo} ocultos` : ''} · ${citasHoy} ${citasHoy === 1 ? 'cita' : 'citas'} hoy`
              : 'El equipo, en el orden de la web.'}
          </p>
        </div>
        <Link
          to="/panel/barberos/nuevo"
          className="inline-flex min-h-11 items-center gap-2 bg-tinta px-5 text-sm font-semibold text-crema transition-colors hover:bg-nogal"
        >
          <Plus size={17} aria-hidden />
          Agregar barbero
        </Link>
      </header>

      <section aria-label="Equipo" className="mt-8">
        {datos.estado === 'error' && !lista && <ErrorCarga error={datos.error} reintentar={datos.reintentar} />}
        {datos.estado === 'cargando' && !lista && <Cargando texto="Cargando el equipo…" />}
        {errorOrden && (
          <p role="alert" className="mb-4 border border-nogal/30 bg-nogal/5 px-4 py-3 text-sm">
            {errorOrden}
          </p>
        )}
        {lista && lista.length === 0 && (
          <p className="border-y border-tinta/10 py-12 text-center text-tinta/60">Todavía no hay barberos. Agrega el primero.</p>
        )}
        {lista && lista.length > 0 && (
          <ol className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
            {lista.map((b, i) => (
              <li key={b.id} className="flex flex-col">
                <Ficha b={b} hoy={hoy} />
                <div className="mt-2 flex items-center justify-between border-t border-tinta/10 pt-1">
                  <span className="tabular font-mono text-xs text-tinta/40">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex">
                    <button
                      type="button"
                      aria-label={`Mover a ${b.nombre} antes`}
                      title="Mover antes"
                      disabled={ordenando || i === 0}
                      onClick={() => void mover(i, -1)}
                      className="grid size-9 place-items-center text-tinta/55 transition-colors hover:bg-tinta/5 hover:text-tinta disabled:pointer-events-none disabled:opacity-25"
                    >
                      <ArrowLeft size={16} aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Mover a ${b.nombre} después`}
                      title="Mover después"
                      disabled={ordenando || i === lista.length - 1}
                      onClick={() => void mover(i, 1)}
                      className="grid size-9 place-items-center text-tinta/55 transition-colors hover:bg-tinta/5 hover:text-tinta disabled:pointer-events-none disabled:opacity-25"
                    >
                      <ArrowRight size={16} aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

function Ficha({ b, hoy }: { b: BarberoPanel; hoy: number }) {
  const atiendeHoy = b.activo && b.dias.includes(hoy)
  const hoyTexto = !b.activo
    ? b.citasHoy
      ? `Oculto, con ${b.citasHoy} ${b.citasHoy === 1 ? 'cita' : 'citas'} hoy`
      : 'No sale en la web'
    : !atiendeHoy
      ? b.citasHoy
        ? `Hoy libre, pero con ${b.citasHoy} ${b.citasHoy === 1 ? 'cita' : 'citas'}`
        : 'Hoy no atiende'
      : b.citasHoy
        ? `${b.citasHoy} ${b.citasHoy === 1 ? 'cita' : 'citas'} hoy`
        : 'Hoy sin citas todavía'

  return (
    <Link to={`/panel/barberos/${b.id}`} className="group block flex-1 outline-offset-4">
      <span className="relative block aspect-[4/5] overflow-hidden bg-tinta/10">
        <img
          src={b.foto}
          alt=""
          loading="lazy"
          className={`size-full object-cover object-[50%_25%] transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
            b.activo ? '' : 'opacity-50 grayscale'
          }`}
        />
        {!b.activo && (
          <span className="absolute left-2 top-2 bg-tinta px-2 py-1 text-xs font-semibold text-crema">Oculto</span>
        )}
      </span>
      <span className="mt-3 block">
        <span className="block text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-nogal">{b.etiqueta}</span>
        <span className="mt-1 block font-display text-[1.45rem] leading-tight text-tinta group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
          {b.nombre}
        </span>
      </span>
      <span className="mt-3 flex gap-[3px]" aria-label={`Atiende: ${b.dias.length ? diasTexto(b.dias) : 'ningún día'}`}>
        {DIAS.map((d) => {
          const on = b.dias.includes(d.n)
          return (
            <span
              key={d.n}
              aria-hidden
              className={`relative grid h-6 flex-1 place-items-center text-[0.65rem] font-semibold ${
                on ? (b.activo ? 'bg-tinta text-crema' : 'bg-tinta/35 text-crema') : 'border border-tinta/15 text-tinta/35'
              }`}
            >
              {d.letra}
              {d.n === hoy && <span className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-nogal" />}
            </span>
          )
        })}
      </span>
      <span className={`mt-3 block text-sm ${atiendeHoy && b.citasHoy ? 'font-semibold text-tinta' : 'text-tinta/55'}`}>{hoyTexto}</span>
    </Link>
  )
}
