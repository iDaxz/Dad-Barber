import { ArrowLeft, ArrowRight, CalendarPlus, Check, ChevronDown, Timer } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Photo } from '../components/ui/Photo'
import { LoadError, Skeleton } from '../components/ui/States'
import { SHOP } from '../data/shop'
import {
  ApiError,
  apiSend,
  diaRelativo,
  soles,
  useApi,
  type ApiBarbero,
  type ApiBloqueo,
  type ApiDia,
  type ApiHorario,
  type ApiProxima,
  type ApiServicio,
  type ApiTicket,
} from '../lib/api'
import {
  cercanas,
  descargarCalendario,
  diaChip,
  diaSemana,
  fechaCorta,
  fechaLarga,
  franja,
  hoyLima,
  nombreDia,
  nombreMes,
  numeroDia,
  partes,
  reloj,
  sumarDias,
} from '../lib/reserva'

/*
 * Reservar (hoja de datos, 7.4). Un paso a la vez: servicio → barbero → día y hora → datos.
 * Arriba, el progreso con lo ya elegido (se puede volver a cualquier paso hecho); abajo, una
 * barra fija con el total y el botón del paso. Cada paso queda en el historial, así el botón
 * "atrás" del celular vuelve al paso anterior en vez de salir de la página.
 * Al reservar, la cita llega sola al panel y al WhatsApp del local (lo hace el servidor).
 */

const PRIMERO_LIBRE = 'primero-libre'
const DIAS_RESERVA = 30
const MIN_APARTADO = 5
const EASE = [0.16, 1, 0.3, 1] as const
const TEXTO_VENCIDA = 'Se liberó tu hora. Elige otra o vuelve a tocar la misma si sigue libre.'
const PASOS = ['Servicio', 'Barbero', 'Día y hora', 'Tus datos'] as const

type Paso = 1 | 2 | 3 | 4
type Aviso = { tipo: 'tomada'; hora: string } | { tipo: 'vencida' } | { tipo: 'error'; texto: string }
type Apartado = ApiBloqueo & { vence: number }

/* ================================================================ piezas */

/** Contador del apartado. Solo este componente se repinta cada segundo. */
function Contador({ vence, onVence }: { vence: number; onVence?: () => void }) {
  const [ahora, setAhora] = useState(() => Date.now())
  const avisado = useRef(false)
  useEffect(() => {
    avisado.current = false
    const id = window.setInterval(() => setAhora(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [vence])
  const resta = vence - ahora
  useEffect(() => {
    if (resta <= 0 && !avisado.current) {
      avisado.current = true
      onVence?.()
    }
  }, [resta, onVence])
  return (
    <span role="timer" className={`tabular font-mono ${resta < 60_000 ? 'text-roble-2' : ''}`}>
      {reloj(resta)}
    </span>
  )
}

function Titulo({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-8">
      <h2 tabIndex={-1} data-titulo-paso className="font-display text-[clamp(1.9rem,4vw,2.75rem)] leading-[1.05] outline-none">
        {children}
      </h2>
      {sub && <p className="mt-3 max-w-[52ch] text-crema/65">{sub}</p>}
    </div>
  )
}

function Alerta({ children, tono = 'roble' }: { children: ReactNode; tono?: 'roble' | 'error' }) {
  return (
    <div role="alert" className={`mb-6 border-l-2 bg-crema/[0.05] px-4 py-3.5 text-crema ${tono === 'error' ? 'border-roble-2' : 'border-roble'}`}>
      {children}
    </div>
  )
}

/** Hora próxima con el punto verde (el verde solo significa "libre"). */
function Proxima({ fecha, hora }: { fecha: string | null; hora: string | null }) {
  if (!fecha || !hora) return <span className="text-crema/45">Sin horas pronto</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-1.5 rounded-full bg-libre" aria-hidden />
      <span className="text-crema/70">{diaRelativo(fecha)}</span>
      <span className="tabular font-mono text-crema">{hora}</span>
    </span>
  )
}

/* ================================================================ progreso */

function Progreso({
  paso,
  valores,
  alcanzable,
  onIr,
}: {
  paso: Paso
  valores: (string | null)[]
  alcanzable: (p: Paso) => boolean
  onIr: (p: Paso) => void
}) {
  return (
    <ol className="grid grid-cols-4 gap-2 sm:gap-4" aria-label="Pasos de la reserva">
      {PASOS.map((nombre, i) => {
        const p = (i + 1) as Paso
        const actual = p === paso
        const hecho = p < paso
        const puede = !actual && alcanzable(p)
        const contenido = (
          <>
            <span
              aria-hidden
              className={`block h-0.5 w-full transition-colors duration-500 ${actual || hecho ? 'bg-roble' : 'bg-crema/15'}`}
            />
            <span className={`mt-2.5 block text-[0.7rem] font-semibold uppercase tracking-[0.16em] sm:text-xs ${actual ? 'text-roble' : hecho ? 'text-crema/70' : 'text-crema/35'}`}>
              {nombre}
            </span>
            <span className={`mt-0.5 block truncate text-sm ${hecho ? 'text-crema' : 'text-transparent'}`}>{valores[i] ?? '·'}</span>
          </>
        )
        return (
          <li key={nombre} aria-current={actual ? 'step' : undefined} className="min-w-0">
            {puede ? (
              <button type="button" onClick={() => onIr(p)} className="group block w-full text-left" aria-label={`${nombre}: ${valores[i] ?? 'sin elegir'}. Cambiar`}>
                {contenido}
              </button>
            ) : (
              <div>{contenido}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/* ================================================================ paso 1 */

function PasoServicio({
  servicios,
  servicioId,
  conExtra,
  onElegir,
  onExtra,
}: {
  servicios: ApiServicio[]
  servicioId: string | null
  conExtra: boolean
  onElegir: (id: string) => void
  onExtra: (v: boolean) => void
}) {
  const principales = servicios.filter((s) => !s.complemento)
  const extra = servicios.find((s) => s.complemento)
  return (
    <div>
      <Titulo>¿Qué te vas a hacer?</Titulo>
      <div role="radiogroup" aria-label="Servicio" className="border-t border-crema/10">
        {principales.map((s) => {
          const activo = s.id === servicioId
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => onElegir(s.id)}
              className={`group relative block w-full border-b border-crema/10 py-5 pl-5 pr-2 text-left transition-colors sm:pl-6 ${
                activo ? 'bg-crema/[0.06]' : 'hover:bg-crema/[0.03]'
              }`}
            >
              <span aria-hidden className={`absolute inset-y-0 left-0 w-0.5 transition-colors ${activo ? 'bg-roble' : 'bg-transparent'}`} />
              <span className="flex items-baseline gap-3">
                <span className={`font-display text-[1.45rem] leading-tight sm:text-[1.65rem] ${activo ? 'text-roble-2' : 'text-crema'}`}>
                  {s.nombre}
                </span>
                <span aria-hidden className="mb-1.5 min-w-6 flex-1 border-b border-dotted border-roble/35" />
                <span className="tabular font-mono text-lg text-crema">{soles(s.precio)}</span>
              </span>
              <span className="mt-1.5 flex gap-3 text-[0.95rem] leading-snug text-crema/60">
                <span className="tabular shrink-0 font-mono text-crema/75">{s.minutos} min</span>
                <span>{s.detalle}</span>
              </span>
            </button>
          )
        })}
      </div>

      {extra && (
        <button
          type="button"
          role="switch"
          aria-checked={conExtra}
          onClick={() => onExtra(!conExtra)}
          className="mt-6 flex w-full items-center gap-4 border border-crema/15 px-5 py-4 text-left transition-colors hover:border-roble/50"
        >
          <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${conExtra ? 'bg-roble' : 'bg-crema/20'}`}>
            <span className={`absolute top-1 size-4 rounded-full bg-crema transition-transform duration-200 ${conExtra ? 'translate-x-6 bg-tinta' : 'translate-x-1'}`} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-crema">Sumar {extra.nombre.toLowerCase()}</span>
            <span className="mt-0.5 block text-sm text-crema/55">{extra.detalle}</span>
          </span>
          <span className="tabular shrink-0 text-right font-mono text-sm text-crema/80">
            + {soles(extra.precio)}
            <span className="block text-crema/50">+ {extra.minutos} min</span>
          </span>
        </button>
      )}
    </div>
  )
}

/* ================================================================ paso 2 */

function PasoBarbero({
  barberos,
  barberoId,
  proximas,
  onElegir,
}: {
  barberos: ApiBarbero[]
  barberoId: string | null
  proximas: ApiProxima[] | undefined
  onElegir: (id: string) => void
}) {
  const de = (id: string) => proximas?.find((p) => p.barberoId === id)
  // La primera hora libre de todo el local
  const primera = proximas
    ?.filter((p) => p.fecha && p.hora)
    .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`))[0]
  const libre = barberoId === PRIMERO_LIBRE

  return (
    <div>
      <Titulo sub="Si te da igual, toma el primero libre: ves todas las horas del local.">¿Con quién?</Titulo>

      <button
        type="button"
        aria-pressed={libre}
        onClick={() => onElegir(PRIMERO_LIBRE)}
        className={`mb-4 flex w-full items-center justify-between gap-4 border px-5 py-5 text-left transition-colors ${
          libre ? 'border-roble bg-roble/[0.1]' : 'border-crema/15 hover:border-roble/50'
        }`}
      >
        <span>
          <span className="block font-display text-2xl text-crema">El primero libre</span>
          <span className="mt-1 block text-sm">
            {proximas ? <Proxima fecha={primera?.fecha ?? null} hora={primera?.hora ?? null} /> : <Skeleton className="h-4 w-28" />}
          </span>
        </span>
        <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full border ${libre ? 'border-roble bg-roble text-tinta' : 'border-crema/30 text-transparent'}`}>
          <Check size={16} strokeWidth={2.25} />
        </span>
      </button>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {barberos.map((b) => {
          const activo = b.id === barberoId
          const p = de(b.id)
          return (
            <li key={b.id}>
              <button
                type="button"
                aria-pressed={activo}
                onClick={() => onElegir(b.id)}
                className={`group relative block w-full text-left outline-offset-4 transition-[box-shadow] duration-300 ${
                  activo ? 'shadow-[0_0_0_2px_var(--color-roble)]' : ''
                }`}
              >
                <Photo
                  frameClassName="aspect-[4/5] w-full"
                  src={b.foto}
                  alt=""
                  className="size-full object-cover object-[50%_25%] transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <span className="block bg-humo px-3.5 pb-4 pt-3">
                  <span className="block font-display text-[1.35rem] leading-tight text-crema">{b.nombreCorto}</span>
                  <span className="mt-0.5 block text-[0.82rem] leading-snug text-crema/55">{b.especialidad}</span>
                  <span className="mt-2.5 block text-[0.82rem]">
                    {proximas ? <Proxima fecha={p?.fecha ?? null} hora={p?.hora ?? null} /> : <Skeleton className="h-4 w-24" />}
                  </span>
                </span>
                {activo && (
                  <span aria-hidden className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-roble text-tinta">
                    <Check size={16} strokeWidth={2.25} />
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ================================================================ paso 3 */

type EstadoDia = 'cerrado' | 'descansa' | 'libre'

function TiraDias({
  dias,
  hoy,
  fecha,
  estado,
  onElegir,
}: {
  dias: string[]
  hoy: string
  fecha: string | null
  estado: (f: string) => EstadoDia
  onElegir: (f: string) => void
}) {
  const tira = useRef<HTMLDivElement>(null)
  // Mantener a la vista el día elegido
  useEffect(() => {
    const el = tira.current?.querySelector<HTMLElement>('[aria-checked="true"]')
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [fecha])

  return (
    <div className="relative -mx-4 sm:mx-0">
      <div
        ref={tira}
        role="radiogroup"
        aria-label="Día"
        className="flex snap-x gap-1.5 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-width:thin] sm:px-0"
      >
        {dias.map((f) => {
          const e = estado(f)
          const activo = f === fecha
          const nota = e === 'cerrado' ? 'Cerrado' : e === 'descansa' ? 'Descansa' : null
          return (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={activo}
              disabled={e !== 'libre'}
              onClick={() => onElegir(f)}
              aria-label={`${fechaLarga(f)}${e === 'cerrado' ? ', local cerrado' : e === 'descansa' ? ', el barbero descansa' : ''}`}
              className={`flex w-[4.25rem] shrink-0 snap-start flex-col items-center gap-1 py-3 transition-colors ${
                activo
                  ? 'bg-roble text-tinta'
                  : e === 'libre'
                    ? 'bg-crema/[0.05] text-crema hover:bg-crema/[0.12]'
                    : 'cursor-not-allowed text-crema/25'
              }`}
            >
              <span className={`text-[0.68rem] font-semibold uppercase tracking-[0.1em] ${activo ? 'text-tinta/75' : e === 'libre' ? 'text-crema/60' : ''}`}>
                {diaChip(f, hoy)}
              </span>
              <span className="tabular font-mono text-xl leading-none">{numeroDia(f)}</span>
              <span className={`text-[0.62rem] leading-none ${activo ? 'text-tinta/70' : nota ? '' : 'text-crema/40'}`}>
                {nota ?? nombreMes(f).slice(0, 3)}
              </span>
            </button>
          )
        })}
      </div>
      {/* Desvanecido en el borde: hay más días a la derecha */}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-ebano to-transparent sm:w-16" />
    </div>
  )
}

function BotonHora({ hora, apartando, onElegir }: { hora: string; apartando: string | null; onElegir: (h: string) => void }) {
  const esta = apartando === hora
  return (
    <button
      type="button"
      disabled={apartando !== null}
      onClick={() => onElegir(hora)}
      aria-busy={esta}
      className={`tabular min-h-12 w-full border font-mono text-base transition-colors disabled:cursor-wait ${
        esta ? 'animate-pulse border-roble bg-roble text-tinta' : 'border-crema/20 text-crema hover:border-roble hover:bg-roble hover:text-tinta'
      }`}
    >
      {hora}
    </button>
  )
}

function Horas({ horas, apartando, onElegir }: { horas: string[]; apartando: string | null; onElegir: (h: string) => void }) {
  const grupos = ['Mañana', 'Tarde', 'Noche']
    .map((g) => ({ g, hs: horas.filter((h) => franja(h) === g) }))
    .filter((x) => x.hs.length > 0)
  return (
    <div className="space-y-7">
      {grupos.map(({ g, hs }) => (
        <div key={g}>
          <p className="text-sm text-crema/55">{g}</p>
          <ul className="mt-2.5 grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-8">
            {hs.map((h) => (
              <li key={h}>
                <BotonHora hora={h} apartando={apartando} onElegir={onElegir} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/* ================================================================ paso 4 */

type Campos = { nombre: string; celular: string; correo: string; nota: string }
type Errores = Partial<Record<keyof Campos, string>>
const MSG = {
  nombre: 'Escribe tu nombre para saber a quién llamar.',
  celular: 'Escribe un celular de 9 dígitos que empiece en 9.',
  correo: 'Revisa el correo, falta la @ o el dominio.',
}

function validar(c: Campos): Errores {
  const e: Errores = {}
  if (c.nombre.trim().length < 2) e.nombre = MSG.nombre
  if (!/^9\d{8}$/.test(c.celular)) e.celular = MSG.celular
  if (c.correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.correo.trim())) e.correo = MSG.correo
  return e
}

function Campo({ id, label, opcional, error, children }: { id: string; label: string; opcional?: boolean; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline gap-2 text-sm font-semibold text-crema">
        {label}
        {opcional && <span className="font-normal text-crema/45">(opcional)</span>}
      </label>
      <div className="mt-2">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-roble-2">
          {error}
        </p>
      )}
    </div>
  )
}

const inputCls = (error?: string) =>
  `block min-h-12 w-full border bg-ebano/70 px-4 text-base text-crema placeholder:text-crema/30 transition-colors focus:border-roble focus:outline-none ${
    error ? 'border-roble-2' : 'border-crema/20 hover:border-crema/35'
  }`

/* ================================================================ ticket */

function Ticket({ t, barberoCorto }: { t: ApiTicket; barberoCorto: string }) {
  const { fecha, hora } = partes(t.inicio)
  const reduce = useReducedMotion()
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titulo.current?.focus()
  }, [])
  const filas: [string, string][] = [
    ['Servicio', t.extra ? `${t.servicio} + ${t.extra.toLowerCase()}` : t.servicio],
    ['Barbero', t.barbero],
    ['Día y hora', `${fechaLarga(fecha)}, ${hora}`],
    ['Precio', soles(Number(t.precio))],
    ['Dónde', `${SHOP.name}, ${SHOP.district}`],
  ]
  return (
    <div className="mx-auto max-w-[90rem] px-4 pb-28 pt-28 sm:px-8 sm:pt-36 lg:px-12">
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, rotate: -0.8 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="mx-auto max-w-lg bg-crema text-tinta shadow-[0_30px_80px_-30px_rgba(0,0,0,0.75)]"
      >
        <div className="px-6 pb-6 pt-8 sm:px-10 sm:pt-10">
          <h1 ref={titulo} tabIndex={-1} className="font-display text-[clamp(2rem,6vw,2.75rem)] leading-[1.02] outline-none">
            Tu cita está reservada
          </h1>
          <p className="mt-3 leading-relaxed text-tinta/70">El local ya la recibió. Te esperamos.</p>
        </div>

        {/* Corte del ticket */}
        <div aria-hidden className="relative h-6">
          <span className="absolute -left-3 top-0 size-6 rounded-full bg-ebano" />
          <span className="absolute -right-3 top-0 size-6 rounded-full bg-ebano" />
          <span className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-tinta/20" />
        </div>

        <div className="px-6 pb-8 pt-5 sm:px-10">
          <p className="text-sm text-tinta/60">Tu código</p>
          <p className="tabular mt-1 select-all font-mono text-[clamp(2.4rem,9vw,3.4rem)] font-semibold leading-none tracking-[0.04em]">
            {t.codigo}
          </p>

          <dl className="mt-8 divide-y divide-tinta/10 border-y border-tinta/10">
            {filas.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-6">
                <dt className="text-sm text-tinta/60">{k}</dt>
                <dd className="font-semibold sm:text-right">{v}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-6 leading-relaxed text-tinta/80">Muestra este código al llegar. Tienes 10 minutos de tolerancia.</p>

          <button
            type="button"
            onClick={() => descargarCalendario(t, barberoCorto)}
            className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 bg-ebano px-5 font-semibold text-crema transition-colors hover:bg-nogal"
          >
            <CalendarPlus size={18} strokeWidth={1.75} aria-hidden />
            Agregar al calendario
          </button>
        </div>
      </motion.div>

      <p className="mt-10 text-center">
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-semibold text-roble underline underline-offset-4 hover:text-roble-2">
          Volver al inicio
        </Link>
      </p>
    </div>
  )
}

/** El local difuminado detrás, como en Barberos. */
function Fondo() {
  return (
    <div aria-hidden className="fixed inset-0 -z-10">
      <img src="/img/historia-puerta.webp" alt="" className="size-full scale-110 object-cover blur-2xl" />
      <div className="absolute inset-0 bg-ebano/90" />
    </div>
  )
}

/* ================================================================ página */

export default function Reservar() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const reduce = useReducedMotion()

  const servicios = useApi<ApiServicio[]>('/servicios')
  const barberos = useApi<ApiBarbero[]>('/barberos')
  const horario = useApi<ApiHorario[]>('/horario')

  // Lo que trae el enlace (servicio, extra, barbero, fecha, hora) se usa una sola vez al entrar
  const [inicial] = useState(() => ({
    servicio: params.get('servicio'),
    barbero: params.get('barbero'),
    fecha: params.get('fecha'),
    hora: params.get('hora'),
    paso: (!params.get('servicio') ? 1 : !params.get('barbero') ? 2 : 3) as Paso,
  }))
  const [servicioId, setServicioId] = useState<string | null>(inicial.servicio)
  const [conExtra, setConExtra] = useState(() => !!params.get('extra'))
  const [barberoId, setBarberoId] = useState<string | null>(inicial.barbero)
  const [fechaElegida, setFechaElegida] = useState<string | null>(inicial.fecha)
  const [bloqueo, setBloqueo] = useState<Apartado | null>(null)
  const [apartando, setApartando] = useState<string | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [ticket, setTicket] = useState<ApiTicket | null>(null)
  const horaPendiente = useRef<string | null>(inicial.hora)

  const listaServ = servicios.data ?? []
  const servicio = listaServ.find((s) => s.id === servicioId && !s.complemento)
  const extra = listaServ.find((s) => s.complemento)
  const extraId = conExtra && extra ? extra.id : null
  const listaBarb = barberos.data ?? []
  const barbero = listaBarb.find((b) => b.id === barberoId)
  const primeroLibre = barberoId === PRIMERO_LIBRE
  const hayBarbero = !!barbero || primeroLibre

  /* ----- paso: vive en la URL (?paso=) para que "atrás" funcione ----- */
  const pasoUrl = Number(params.get('paso')) || inicial.paso
  const paso: Paso = !servicio ? 1 : !hayBarbero ? (Math.min(pasoUrl, 2) as Paso) : !bloqueo && pasoUrl === 4 ? 3 : (pasoUrl as Paso)
  const alcanzable = (p: Paso) => (p === 1 ? true : p === 2 ? !!servicio : p === 3 ? !!servicio && hayBarbero : !!bloqueo)

  const conPaso = (p: Paso) => {
    const n = new URLSearchParams(params)
    n.set('paso', String(p))
    return n
  }
  const ir = (p: Paso) => {
    setAviso(null)
    if (p < paso && (location.state as { desde?: number } | null)?.desde === p) {
      navigate(-1) // volver por el historial, así no se apilan pasos repetidos
    } else {
      setParams(conPaso(p), { replace: p < paso, state: { desde: paso } })
    }
  }

  // Al cambiar de paso: llevar el foco al título y subir hasta el progreso
  const montado = useRef(false)
  const progreso = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!montado.current) {
      montado.current = true
      return
    }
    const r = requestAnimationFrame(() => {
      const top = progreso.current?.getBoundingClientRect().top ?? 0
      if (top < 0) progreso.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      document.querySelector<HTMLElement>('[data-titulo-paso]')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(r)
  }, [paso, reduce])

  /* ----- próximas horas por barbero (paso 2) ----- */
  const proximas = useApi<ApiProxima[]>(servicio && paso >= 2 ? `/barberos/proximas?servicio=${servicio.id}` : null)

  /* ----- días ----- */
  const [hoy] = useState(hoyLima)
  const diasCal = useMemo(() => Array.from({ length: DIAS_RESERVA + 1 }, (_, i) => sumarDias(hoy, i)), [hoy])
  const abiertos = new Set((horario.data ?? []).map((h) => h.diaSemana))
  const diasBarbero = barbero ? new Set(barbero.dias) : new Set(listaBarb.flatMap((b) => b.dias))
  const estadoDia = (f: string): EstadoDia => {
    const d = diaSemana(f)
    if (!abiertos.has(d)) return 'cerrado'
    if (!diasBarbero.has(d)) return 'descansa'
    return 'libre'
  }
  const sirve = (f: string) => diasCal.includes(f) && estadoDia(f) === 'libre'
  // Si la fecha elegida no sirve para este barbero, el primer día que atiende
  const fecha =
    horario.status !== 'ready' ? null : fechaElegida && sirve(fechaElegida) ? fechaElegida : (diasCal.find(sirve) ?? null)

  /* ----- horas libres ----- */
  const rutaDia =
    paso >= 3 && servicio && hayBarbero && fecha
      ? `/disponibilidad?fecha=${fecha}&servicio=${servicio.id}${extraId ? `&extra=${extraId}` : ''}${primeroLibre ? '' : `&barbero=${barberoId}`}`
      : null
  const dia = useApi<ApiDia>(rutaDia)
  const horas = useMemo(() => (dia.status === 'ready' ? [...new Set(dia.data.barberos.flatMap((b) => b.horas))].sort() : []), [dia])
  const refrescar = dia.retry

  useEffect(() => {
    window.addEventListener('online', refrescar)
    return () => window.removeEventListener('online', refrescar)
  }, [refrescar])

  /* ----- apartado de 5 minutos ----- */
  const token = useRef<string | null>(null)
  const liberar = useCallback((keepalive = false) => {
    const t = token.current
    token.current = null
    if (t) apiSend('DELETE', `/reservas/bloqueos/${t}`, undefined, keepalive).catch(() => {})
  }, [])
  // Al salir de la página, soltar la hora para que otro la tome
  useEffect(() => {
    const salir = () => liberar(true)
    window.addEventListener('pagehide', salir)
    return () => {
      window.removeEventListener('pagehide', salir)
      salir()
    }
  }, [liberar])
  // Si se vuelve a un paso anterior (también con el "atrás" del navegador), la hora se suelta
  useEffect(() => {
    if (paso < 4 && token.current) {
      liberar()
      setBloqueo(null)
    }
  }, [paso, liberar])

  const apartar = useCallback(
    async (h: string) => {
      if (!servicio || !barberoId || !fecha) return
      liberar()
      setAviso(null)
      setApartando(h)
      try {
        const b = await apiSend<ApiBloqueo>('POST', '/reservas/bloqueos', {
          servicio: servicio.id,
          extra: extraId,
          barbero: barberoId,
          inicio: `${fecha}T${h}:00`,
        })
        token.current = b.token
        setBloqueo({ ...b, vence: Date.now() + MIN_APARTADO * 60_000 })
        setParams(
          (prev) => {
            const n = new URLSearchParams(prev)
            n.set('paso', '4')
            return n
          },
          { state: { desde: 3 } },
        )
      } catch (e) {
        const err = e as ApiError
        if (err.status === 409) {
          setAviso({ tipo: 'tomada', hora: h })
          refrescar()
        } else {
          setAviso({ tipo: 'error', texto: err.message })
        }
      } finally {
        setApartando(null)
      }
    },
    [servicio, barberoId, fecha, extraId, liberar, refrescar, setParams],
  )

  // Hora que llegó en el enlace: apartarla en cuanto se sepa que está libre
  useEffect(() => {
    const h = horaPendiente.current
    if (!h || paso !== 3 || dia.status !== 'ready' || fecha !== inicial.fecha) return
    horaPendiente.current = null
    if (horas.includes(h)) void apartar(h)
  }, [paso, dia.status, horas, fecha, inicial.fecha, apartar])

  const vencio = useCallback(() => {
    token.current = null
    setBloqueo(null)
    setAviso({ tipo: 'vencida' })
    refrescar()
  }, [refrescar])

  /* ----- formulario ----- */
  const [campos, setCampos] = useState<Campos>({ nombre: '', celular: '', correo: '', nota: '' })
  const [errores, setErrores] = useState<Errores>({})
  const [intentado, setIntentado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorForm, setErrorForm] = useState<string | null>(null)
  const [masDatos, setMasDatos] = useState(false)

  const cambiar = (k: keyof Campos, v: string) => {
    const nuevos = { ...campos, [k]: k === 'celular' ? v.replace(/\D/g, '').slice(0, 9) : v }
    setCampos(nuevos)
    if (intentado) setErrores(validar(nuevos))
  }

  const reservar = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!bloqueo || enviando) return
    setIntentado(true)
    const e = validar(campos)
    setErrores(e)
    if (e.correo) setMasDatos(true)
    const primero = Object.keys(e)[0]
    if (primero) {
      requestAnimationFrame(() => document.getElementById(`campo-${primero}`)?.focus())
      return
    }
    setEnviando(true)
    setErrorForm(null)
    try {
      const t = await apiSend<ApiTicket>('POST', '/reservas', {
        token: bloqueo.token,
        nombre: campos.nombre.trim(),
        celular: campos.celular,
        correo: campos.correo.trim() || null,
        nota: campos.nota.trim() || null,
      })
      token.current = null
      setTicket(t)
      window.scrollTo(0, 0)
    } catch (err) {
      const x = err as ApiError
      if (x.status === 410) {
        vencio()
      } else if (x.status === 409 && x.message.includes('acaba de tomarse')) {
        token.current = null
        setBloqueo(null)
        setAviso({ tipo: 'tomada', hora: partes(bloqueo.inicio).hora })
        refrescar()
      } else if (x.status === 400 && Object.keys(x.campos).length) {
        setErrores(x.campos as Errores)
      } else {
        setErrorForm(x.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  /* ================================================================ vistas */

  if (ticket) {
    const corto = listaBarb.find((b) => b.id === bloqueo?.barberoId)?.nombreCorto ?? ticket.barbero.split(' ')[0]
    return (
      <div className="relative isolate">
        <Fondo />
        <Ticket t={ticket} barberoCorto={corto} />
      </div>
    )
  }

  const carga = servicios.status === 'loading' || barberos.status === 'loading'
  const errorCarga = servicios.status === 'error' ? servicios : barberos.status === 'error' ? barberos : null
  const minutos = (servicio?.minutos ?? 0) + (extraId && extra ? extra.minutos : 0)
  const precio = (servicio?.precio ?? 0) + (extraId && extra ? extra.precio : 0)
  const horaElegida = bloqueo ? partes(bloqueo.inicio).hora : null
  const asignado = bloqueo ? (listaBarb.find((b) => b.id === bloqueo.barberoId)?.nombreCorto ?? bloqueo.barbero.split(' ')[0]) : null

  const valores = [
    servicio ? `${servicio.nombre}${extraId ? ' + lavado' : ''}` : null,
    primeroLibre ? (asignado ?? 'El primero libre') : (barbero?.nombreCorto ?? null),
    bloqueo && fecha ? `${diaChip(fecha, hoy)} ${numeroDia(fecha)}, ${horaElegida}` : null,
    null,
  ]

  const siguiente = fecha ? diasCal.find((f) => f > fecha && sirve(f)) : undefined
  const sinHoras = fecha ? `${primeroLibre ? 'No quedan horas libres' : `${barbero?.nombreCorto} no tiene horas libres`} el ${nombreDia(fecha)}.` : ''

  // Botón de la barra según el paso
  const accion =
    paso === 1
      ? { texto: 'Continuar', listo: !!servicio, onClick: () => ir(hayBarbero ? 3 : 2) }
      : paso === 2
        ? { texto: 'Continuar', listo: hayBarbero, onClick: () => ir(3) }
        : paso === 3
          ? { texto: 'Elige una hora', listo: false, onClick: () => {} }
          : { texto: enviando ? 'Reservando…' : 'Reservar cita', listo: !enviando, onClick: undefined }

  let contenido: ReactNode
  if (paso === 1) {
    contenido = (
      <PasoServicio
        servicios={listaServ}
        servicioId={servicioId}
        conExtra={conExtra}
        onElegir={setServicioId}
        onExtra={setConExtra}
      />
    )
  } else if (paso === 2) {
    contenido = (
      <PasoBarbero
        barberos={listaBarb}
        barberoId={barberoId}
        proximas={proximas.data}
        onElegir={(id) => {
          setBarberoId(id)
          ir(3)
        }}
      />
    )
  } else if (paso === 3) {
    contenido = (
      <div>
        <Titulo sub={`${servicio?.nombre}${extraId ? ' + lavado' : ''} · ${minutos} min${primeroLibre ? ' · el primero libre' : ` · con ${barbero?.nombreCorto}`}`}>
          ¿Cuándo vienes?
        </Titulo>

        {horario.status === 'error' && <LoadError error={horario.error} retry={horario.retry} />}
        {horario.status === 'loading' && <Skeleton className="h-24 w-full" />}
        {horario.status === 'ready' && (
          <TiraDias
            dias={diasCal}
            hoy={hoy}
            fecha={fecha}
            estado={estadoDia}
            onElegir={(f) => {
              setAviso(null)
              setFechaElegida(f)
            }}
          />
        )}

        <div aria-live="polite" className="mt-8">
          {fecha && (
            <p className="mb-6 flex flex-wrap items-baseline gap-x-3 font-display text-2xl text-crema">
              {fechaLarga(fecha)}
              {dia.status === 'ready' && horas.length > 0 && (
                <span className="font-sans text-sm text-crema/55">
                  {horas.length} {horas.length === 1 ? 'hora libre' : 'horas libres'}
                </span>
              )}
            </p>
          )}

          {aviso?.tipo === 'tomada' && dia.status === 'ready' && (
            <Alerta>
              <p>
                Alguien acaba de reservar las <span className="tabular font-mono">{aviso.hora}</span>.{' '}
                {cercanas(horas, aviso.hora).length > 0 ? 'Estas siguen libres:' : 'Prueba otro día u otro barbero.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {cercanas(horas, aviso.hora).map((h) => (
                  <div key={h} className="w-20">
                    <BotonHora hora={h} apartando={apartando} onElegir={apartar} />
                  </div>
                ))}
              </div>
            </Alerta>
          )}
          {aviso?.tipo === 'vencida' && <Alerta>{TEXTO_VENCIDA}</Alerta>}
          {aviso?.tipo === 'error' && <Alerta tono="error">{aviso.texto}</Alerta>}

          {!fecha && horario.status === 'ready' && <p className="text-crema/70">No hay días con atención en el próximo mes. Elige a otro barbero.</p>}
          {rutaDia && dia.status === 'loading' && (
            <div aria-busy="true" aria-label="Cargando horas libres" className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-8">
              {Array.from({ length: 16 }, (_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          )}
          {dia.status === 'error' && <LoadError error={dia.error} retry={dia.retry} />}
          {dia.status === 'ready' && horas.length > 0 && <Horas horas={horas} apartando={apartando} onElegir={apartar} />}
          {dia.status === 'ready' && horas.length === 0 && (
            <p className="border border-dashed border-crema/20 p-6 text-crema/85">
              {dia.data.aviso ?? sinHoras}{' '}
              {siguiente && (
                <>
                  Prueba el{' '}
                  <button type="button" onClick={() => setFechaElegida(siguiente)} className="font-semibold text-roble underline underline-offset-4 hover:text-roble-2">
                    {fechaCorta(siguiente)}
                  </button>
                  {primeroLibre ? '.' : ' o '}
                </>
              )}
              {!primeroLibre && (
                <>
                  <button type="button" onClick={() => ir(2)} className="font-semibold text-roble underline underline-offset-4 hover:text-roble-2">
                    elige a otro barbero
                  </button>
                  .
                </>
              )}
            </p>
          )}
        </div>
      </div>
    )
  } else {
    contenido = bloqueo && (
      <form id="form-reserva" noValidate onSubmit={reservar} className="max-w-xl">
        <Titulo>¿A nombre de quién?</Titulo>

        <p className="mb-8 flex items-center gap-3 border border-roble/40 bg-roble/[0.08] px-4 py-3 text-crema">
          <Timer size={18} strokeWidth={1.75} className="shrink-0 text-roble" aria-hidden />
          <span>
            Te guardamos las <span className="tabular font-mono">{horaElegida}</span>
            {primeroLibre && asignado ? ` con ${asignado}` : ''} por <Contador vence={bloqueo.vence} onVence={vencio} />
          </span>
        </p>

        <div className="space-y-6">
          <Campo id="campo-nombre" label="Nombre" error={errores.nombre}>
            <input
              id="campo-nombre"
              autoComplete="name"
              autoCapitalize="words"
              value={campos.nombre}
              maxLength={80}
              onChange={(e) => cambiar('nombre', e.target.value)}
              aria-invalid={!!errores.nombre}
              aria-describedby={errores.nombre ? 'campo-nombre-error' : undefined}
              className={inputCls(errores.nombre)}
            />
          </Campo>
          <Campo id="campo-celular" label="Celular" error={errores.celular}>
            <div className="flex">
              <span className="tabular grid min-h-12 place-items-center border border-r-0 border-crema/20 bg-crema/[0.05] px-3.5 font-mono text-crema/60">+51</span>
              <input
                id="campo-celular"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="9XX XXX XXX"
                value={campos.celular}
                onChange={(e) => cambiar('celular', e.target.value)}
                aria-invalid={!!errores.celular}
                aria-describedby={errores.celular ? 'campo-celular-error' : undefined}
                className={`tabular font-mono ${inputCls(errores.celular)}`}
              />
            </div>
          </Campo>

          {!masDatos ? (
            <button
              type="button"
              onClick={() => setMasDatos(true)}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-roble hover:text-roble-2"
            >
              <ChevronDown size={16} strokeWidth={2} aria-hidden />
              Agregar correo o una nota
            </button>
          ) : (
            <>
              <Campo id="campo-correo" label="Correo" opcional error={errores.correo}>
                <input
                  id="campo-correo"
                  type="email"
                  autoComplete="email"
                  value={campos.correo}
                  onChange={(e) => cambiar('correo', e.target.value)}
                  aria-invalid={!!errores.correo}
                  aria-describedby={errores.correo ? 'campo-correo-error' : undefined}
                  className={inputCls(errores.correo)}
                />
              </Campo>
              <Campo id="campo-nota" label="Nota para el barbero" opcional error={errores.nota}>
                <textarea
                  id="campo-nota"
                  rows={3}
                  maxLength={300}
                  placeholder="Ej.: es mi primera vez, traigo foto del corte"
                  value={campos.nota}
                  onChange={(e) => cambiar('nota', e.target.value)}
                  className={`${inputCls(errores.nota)} py-3`}
                />
              </Campo>
            </>
          )}
        </div>

        {errorForm && (
          <div className="mt-6">
            <Alerta tono="error">{errorForm}</Alerta>
          </div>
        )}

        <p className="mt-8 text-sm leading-relaxed text-crema/55">
          Al reservar, tu cita le llega al local al instante. Pagas allá: efectivo, tarjeta, Yape o Plin.
        </p>
      </form>
    )
  }

  return (
    <div className="relative isolate">
      <Fondo />

      <div className="mx-auto max-w-[72rem] px-4 pb-40 pt-28 sm:px-8 sm:pt-36 lg:px-12">
        <header className="max-w-[40rem]">
          <h1 className="font-display text-[clamp(2.4rem,5.5vw,4rem)] font-medium leading-[0.98] tracking-[-0.02em]">
            Reserva tu cita en <span className="italic text-roble-2">Dad Barber</span>
          </h1>
          <p className="mt-4 text-crema/70">Cuatro pasos, un minuto. Te guardamos la hora 5 minutos mientras completas tus datos.</p>
        </header>

        <div ref={progreso} className="scroll-mt-24 pt-10 sm:pt-14">
          <Progreso paso={paso} valores={valores} alcanzable={alcanzable} onIr={ir} />
        </div>

        <div className="pt-10 sm:pt-14">
          {carga && (
            <div aria-busy="true" aria-label="Cargando" className="space-y-3">
              <Skeleton className="mb-6 h-10 w-64" />
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          )}
          {errorCarga && <LoadError error={errorCarga.error!} retry={errorCarga.retry} />}
          {!carga && !errorCarga && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={paso}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: -16 }}
                transition={{ duration: 0.32, ease: EASE }}
              >
                {contenido}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Barra fija: lo elegido, el total y el botón del paso */}
      {!carga && !errorCarga && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-crema/10 bg-ebano/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
          <div className="mx-auto flex max-w-[72rem] items-center gap-3 px-4 sm:gap-6 sm:px-8 lg:px-12">
            {paso > 1 && (
              <button
                type="button"
                onClick={() => ir((paso - 1) as Paso)}
                aria-label="Paso anterior"
                className="grid size-12 shrink-0 place-items-center border border-crema/20 text-crema transition-colors hover:border-crema/50"
              >
                <ArrowLeft size={18} strokeWidth={1.75} aria-hidden />
              </button>
            )}
            <div className="min-w-0 flex-1">
              {servicio ? (
                <>
                  <p className="tabular flex items-baseline gap-2 font-mono">
                    <span className="text-xl text-crema">{soles(precio)}</span>
                    <span className="text-sm text-crema/50">{minutos} min</span>
                  </p>
                  <p className="truncate text-sm text-crema/60">
                    {bloqueo ? (
                      <>
                        Hora guardada <Contador vence={bloqueo.vence} />
                      </>
                    ) : (
                      [servicio.nombre, valores[1]].filter(Boolean).join(' · ')
                    )}
                  </p>
                </>
              ) : (
                <p className="text-sm text-crema/55">Elige un servicio</p>
              )}
            </div>
            <button
              type={paso === 4 ? 'submit' : 'button'}
              form={paso === 4 ? 'form-reserva' : undefined}
              disabled={!accion.listo}
              onClick={accion.onClick}
              aria-busy={paso === 4 && enviando}
              className={`group inline-flex min-h-12 shrink-0 items-center gap-2 px-5 font-semibold transition-colors sm:px-7 ${
                accion.listo ? 'bg-roble text-tinta hover:bg-roble-2' : 'cursor-not-allowed bg-crema/10 text-crema/45'
              }`}
            >
              {accion.texto}
              {accion.listo && paso < 4 && (
                <ArrowRight size={18} strokeWidth={1.75} className="transition-transform group-hover:translate-x-1" aria-hidden />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
