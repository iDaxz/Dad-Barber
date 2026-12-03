import { ArrowLeft, ChevronRight, MessageCircle, Phone, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { soles } from '../../lib/api'
import {
  celularTexto,
  fechaDe,
  hora,
  usePanel,
  usePanelGet,
  type ClienteFicha,
  type ClienteResumen,
  type PedidoPanel,
} from '../../lib/panel'
import { fechaCorta, hoyLima, nombreMes } from '../../lib/reserva'
import { TarjetaPedido } from './Pedidos'
import { Cargando, ErrorCarga, EstadoChip } from './ui'

/*
 * Clientes: no se cargan a mano, salen de las reservas (un cliente = un celular).
 * A la izquierda la lista con buscador y grupos útiles para el local (con cita, frecuentes,
 * los que no vuelven, los que faltan); a la derecha la ficha: cómo contactarlo, su próxima cita,
 * con quién se atiende y todo su historial. En el celular, primero la lista y luego la ficha.
 */

/** Días sin venir para contarlo entre "hace tiempo que no viene". */
const SIN_VOLVER = 45

type Grupo = 'todos' | 'cita' | 'frecuentes' | 'volver' | 'faltas' | 'marcar'

const GRUPOS: { id: Grupo; nombre: string; ayuda: string; filtro: (c: ClienteResumen, hoy: string) => boolean }[] = [
  { id: 'todos', nombre: 'Todos', ayuda: '', filtro: () => true },
  { id: 'cita', nombre: 'Con cita', ayuda: 'Tienen una cita que viene.', filtro: (c) => c.proxima !== null },
  { id: 'frecuentes', nombre: 'Frecuentes', ayuda: 'Vinieron 3 veces o más.', filtro: (c) => c.visitas >= 3 },
  {
    id: 'volver',
    nombre: 'No vuelven',
    ayuda: `Vinieron antes, pero hace más de ${SIN_VOLVER} días y no tienen cita. Buen momento para escribirles.`,
    filtro: (c, hoy) => c.proxima === null && c.ultimaVisita !== null && diasEntre(c.ultimaVisita, hoy) > SIN_VOLVER,
  },
  { id: 'faltas', nombre: 'Faltaron', ayuda: 'No llegaron a alguna cita sin cancelar.', filtro: (c) => c.faltas > 0 },
  {
    id: 'marcar',
    nombre: 'Sin marcar',
    ayuda: 'Tienen citas que ya pasaron y nadie marcó si vinieron. Márcalas para que sus visitas cuenten bien.',
    filtro: (c) => c.sinMarcar > 0,
  },
]

function diasEntre(desde: string, hasta: string) {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / 86_400_000)
}

/** "hoy", "ayer", "hace 5 días", "hace 3 semanas", "hace 4 meses" */
function hace(fecha: string, hoy: string) {
  const d = diasEntre(fecha, hoy)
  if (d <= 0) return 'hoy'
  if (d === 1) return 'ayer'
  if (d < 14) return `hace ${d} días`
  if (d < 60) return `hace ${Math.round(d / 7)} semanas`
  const m = Math.round(d / 30)
  return m < 12 ? `hace ${m} meses` : `hace más de un año`
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function Clientes() {
  const { celular } = useParams()
  const { version } = usePanel()
  const datos = usePanelGet<ClienteResumen[]>('/clientes', version)
  const [busqueda, setBusqueda] = useState('')
  const [grupo, setGrupo] = useState<Grupo>('todos')
  const hoy = hoyLima()

  const lista = datos.datos ?? []
  const cuenta = useMemo(
    () => Object.fromEntries(GRUPOS.map((g) => [g.id, lista.filter((c) => g.filtro(c, hoy)).length])) as Record<Grupo, number>,
    [lista, hoy],
  )
  const visibles = useMemo(() => {
    const q = sinTildes(busqueda.trim())
    const digitos = busqueda.replace(/\D/g, '')
    const g = GRUPOS.find((x) => x.id === grupo)!
    return lista.filter(
      (c) => g.filtro(c, hoy) && (!q || sinTildes(c.nombre).includes(q) || (digitos.length >= 3 && c.celular.includes(digitos))),
    )
  }, [lista, busqueda, grupo, hoy])
  const ayuda = GRUPOS.find((g) => g.id === grupo)!.ayuda

  return (
    <div>
      <header className={celular ? 'hidden lg:block' : ''}>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">Clientes</h1>
        <p className="mt-2 text-tinta/65">
          {datos.datos
            ? `${lista.length} ${lista.length === 1 ? 'persona ha' : 'personas han'} reservado. Se suman solos con cada reserva.`
            : 'Se suman solos con cada reserva.'}
        </p>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:gap-14">
        {/* Lista */}
        <section aria-label="Lista de clientes" className={celular ? 'hidden lg:block' : ''}>
          <label className="relative block">
            <span className="sr-only">Buscar por nombre o celular</span>
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta/40" aria-hidden />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Nombre o celular"
              className="min-h-12 w-full border border-tinta/20 bg-white/60 pl-10 pr-10 text-[1rem] outline-none placeholder:text-tinta/40 focus:border-tinta focus:bg-white"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                aria-label="Borrar búsqueda"
                className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-tinta/50 hover:text-tinta"
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </label>

          <div role="group" aria-label="Grupos" className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
            {GRUPOS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={grupo === g.id}
                onClick={() => setGrupo(g.id)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 px-3 text-sm font-semibold transition-colors ${
                  grupo === g.id ? 'bg-tinta text-crema' : 'border border-tinta/15 text-tinta/70 hover:border-tinta/40'
                }`}
              >
                {g.nombre}
                <span className={`tabular font-mono text-xs ${grupo === g.id ? 'text-crema/60' : 'text-tinta/40'}`}>{cuenta[g.id] ?? 0}</span>
              </button>
            ))}
          </div>
          {ayuda && <p className="mt-2 text-sm text-tinta/55">{ayuda}</p>}

          <div className="mt-4">
            {datos.estado === 'error' && !datos.datos && <ErrorCarga error={datos.error} reintentar={datos.reintentar} />}
            {datos.estado === 'cargando' && !datos.datos && <Cargando texto="Cargando los clientes…" />}
            {datos.datos && visibles.length === 0 && (
              <p className="border-y border-tinta/10 py-10 text-center text-sm text-tinta/55">
                {lista.length === 0
                  ? 'Todavía nadie ha reservado. Cada reserva nueva suma a su cliente aquí.'
                  : busqueda
                    ? 'Nadie coincide con esa búsqueda.'
                    : 'Nadie en este grupo por ahora.'}
              </p>
            )}
            {visibles.length > 0 && (
              <ul className="border-t border-tinta/10">
                {visibles.map((c) => (
                  <li key={c.celular}>
                    <Fila c={c} hoy={hoy} elegido={c.celular === celular} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Ficha */}
        <section aria-label="Ficha del cliente" className={celular ? '' : 'hidden lg:block'}>
          {celular ? (
            <Ficha key={celular} celular={celular} hoy={hoy} />
          ) : (
            <div className="sticky top-24 hidden border border-dashed border-tinta/20 px-8 py-16 text-center lg:block">
              <p className="font-display text-2xl text-tinta/70">Elige a alguien de la lista</p>
              <p className="mx-auto mt-2 max-w-[34ch] text-sm text-tinta/50">
                Verás su próxima cita, con quién se atiende, qué se hace y todo su historial.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function Fila({ c, hoy, elegido }: { c: ClienteResumen; hoy: string; elegido: boolean }) {
  const detalle = c.proxima
    ? `Cita ${fechaCorta(fechaDe(c.proxima.inicio))}, ${hora(c.proxima.inicio)}`
    : c.ultimaVisita
      ? `Vino ${hace(c.ultimaVisita, hoy)}`
      : c.ultimaCita
        ? `Última cita ${hace(c.ultimaCita, hoy)}${c.sinMarcar ? ', sin marcar' : ''}`
        : 'Aún no ha venido'
  return (
    <Link
      to={`/panel/clientes/${c.celular}`}
      aria-current={elegido ? 'true' : undefined}
      className={`group flex items-center gap-3 border-b border-tinta/10 py-3 pl-3 pr-2 transition-colors ${
        elegido ? 'bg-tinta/[0.06] shadow-[inset_3px_0_0_var(--color-tinta)]' : 'hover:bg-tinta/[0.03]'
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{c.nombre}</p>
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-sm text-tinta/55">
          <span className="tabular font-mono">{celularTexto(c.celular)}</span>
          <span aria-hidden>·</span>
          <span className={c.proxima ? 'font-semibold text-tinta' : ''}>{detalle}</span>
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="tabular font-mono text-lg leading-none">{c.visitas}</p>
        <p className="mt-1 text-[0.7rem] text-tinta/45">{c.visitas === 1 ? 'visita' : 'visitas'}</p>
      </div>
      <ChevronRight size={17} className="shrink-0 text-tinta/30 lg:hidden" aria-hidden />
    </Link>
  )
}

function Ficha({ celular, hoy }: { celular: string; hoy: string }) {
  const { version, abrirCita } = usePanel()
  const datos = usePanelGet<ClienteFicha>(`/clientes/${celular}`, version)
  const pedidos = usePanelGet<PedidoPanel[]>(`/clientes/${celular}/pedidos`, version).datos ?? []

  if (!datos.datos) {
    return (
      <div>
        <Volver />
        {datos.estado === 'error' ? <ErrorCarga error={datos.error} reintentar={datos.reintentar} /> : <Cargando texto="Abriendo la ficha…" />}
      </div>
    )
  }
  const { resumen: c, citas } = datos.datos
  const mes = nombreMes(c.primeraCita)
  const desde = `${mes.charAt(0).toUpperCase()}${mes.slice(1, 3)} ${c.primeraCita.slice(0, 4)}`
  const primerNombre = c.nombre.split(' ')[0]

  return (
    <div>
      <Volver />
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h2 className="font-display text-[clamp(2rem,3.5vw,2.75rem)] leading-none text-tinta">{c.nombre}</h2>
          <p className="mt-2 text-tinta/60">
            <span className="tabular font-mono">{celularTexto(c.celular)}</span>
            {c.correo && <span className="break-all"> · {c.correo}</span>}
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`https://wa.me/51${c.celular}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 bg-tinta px-4 text-sm font-semibold text-crema transition-colors hover:bg-nogal"
          >
            <MessageCircle size={16} aria-hidden />
            WhatsApp
          </a>
          <a
            href={`tel:+51${c.celular}`}
            className="inline-flex min-h-11 items-center gap-2 border border-tinta/20 px-4 text-sm font-semibold hover:border-tinta"
          >
            <Phone size={16} aria-hidden />
            Llamar
          </a>
        </div>
      </header>

      {/* Números */}
      <dl className="mt-7 grid grid-cols-2 border-y border-tinta/10 sm:grid-cols-4">
        <Dato nombre="Visitas" valor={String(c.visitas)} />
        <Dato nombre="Ha gastado" valor={soles(c.gastado)} />
        <Dato nombre="Faltó" valor={c.faltas ? `${c.faltas} ${c.faltas === 1 ? 'vez' : 'veces'}` : 'Nunca'} alerta={c.faltas > 1} />
        <Dato nombre="Cliente desde" valor={desde} />
      </dl>

      {c.sinMarcar > 0 && (
        <p role="status" className="mt-4 border border-nogal/30 bg-nogal/5 px-4 py-3 text-sm">
          <strong>
            {c.sinMarcar === 1 ? '1 cita pasada sigue sin marcar.' : `${c.sinMarcar} citas pasadas siguen sin marcar.`}
          </strong>{' '}
          Ábrela en el historial y marca si vino o no: así cuenta en sus visitas y en lo que ha gastado.
        </p>
      )}

      {/* Próxima cita y lo que suele pedir */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {c.proxima ? (
          <button
            type="button"
            onClick={() => abrirCita(c.proxima!.codigo, fechaDe(c.proxima!.inicio))}
            className="group bg-tinta p-5 text-left text-crema transition-colors hover:bg-nogal"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-roble">Próxima cita</p>
            <p className="mt-2 font-display text-2xl capitalize leading-tight">
              {fechaCorta(fechaDe(c.proxima.inicio))}, {hora(c.proxima.inicio)}
            </p>
            <p className="mt-1 text-sm text-crema/70">
              {c.proxima.servicio} con {c.proxima.barbero}
            </p>
            <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-crema/85 group-hover:text-crema">
              Ver la cita <ChevronRight size={15} aria-hidden />
            </p>
          </button>
        ) : (
          <div className="border border-tinta/15 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-tinta/50">Próxima cita</p>
            <p className="mt-2 text-tinta/70">
              {c.ultimaVisita ? `Sin cita. Vino por última vez ${hace(c.ultimaVisita, hoy)}.` : 'Sin cita por ahora.'}
            </p>
          </div>
        )}
        <div className="border border-tinta/15 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-tinta/50">Lo de siempre</p>
          {c.barberoFrecuente ? (
            <p className="mt-2 leading-relaxed text-tinta/80">
              Se atiende con <strong className="text-tinta">{c.barberoFrecuente}</strong> y suele pedir{' '}
              <strong className="text-tinta">{c.servicioFrecuente}</strong>.
            </p>
          ) : (
            <p className="mt-2 text-tinta/60">Aún no ha venido: lo sabremos después de su primera visita.</p>
          )}
        </div>
      </div>

      {/* Historial */}
      <h3 className="mt-9 text-sm font-semibold text-tinta/60">
        Historial de {primerNombre} · {citas.length} {citas.length === 1 ? 'cita' : 'citas'}
      </h3>
      <ol className="mt-3 border-t border-tinta/10">
        {citas.map((ci) => {
          const fecha = fechaDe(ci.inicio)
          const activa = ci.estado === 'CONFIRMADA' || ci.estado === 'LLEGO'
          const futura = activa && Date.parse(ci.fin) >= Date.now()
          const porMarcar = activa && !futura
          return (
            <li key={ci.codigo}>
              <button
                type="button"
                onClick={() => abrirCita(ci.codigo, fecha)}
                className={`flex w-full items-start gap-4 border-b border-tinta/10 py-3 text-left transition-colors hover:bg-tinta/[0.03] ${
                  porMarcar ? 'shadow-[inset_3px_0_0_var(--color-nogal)] pl-3' : ''
                }`}
              >
                <div className="w-20 shrink-0">
                  <p className={`tabular font-mono text-sm ${futura ? 'font-semibold text-tinta' : 'text-tinta/70'}`}>
                    {fecha.slice(8, 10)}/{fecha.slice(5, 7)}/{fecha.slice(2, 4)}
                  </p>
                  <p className="tabular font-mono text-xs text-tinta/45">{hora(ci.inicio)}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {ci.servicio}
                    {ci.extra ? ` + ${ci.extra.toLowerCase()}` : ''}
                  </p>
                  <p className="text-sm text-tinta/55">
                    con {ci.barbero.split(' ')[0]} · {soles(ci.precio)}
                  </p>
                  {ci.nota && <p className="mt-1 text-sm italic text-tinta/60">“{ci.nota}”</p>}
                </div>
                {porMarcar ? (
                  <span className="inline-flex h-6 items-center whitespace-nowrap border border-nogal/40 px-2 text-xs font-semibold text-nogal">
                    Sin marcar
                  </span>
                ) : (
                  <EstadoChip estado={ci.estado} />
                )}
              </button>
            </li>
          )
        })}
      </ol>
      {c.nombre && citas.some((ci) => ci.cliente !== c.nombre) && (
        <p className="mt-3 text-xs text-tinta/45">El nombre que se muestra es el de su reserva más reciente.</p>
      )}

      {pedidos.length > 0 && (
        <>
          <h3 className="mt-9 text-sm font-semibold text-tinta/60">
            Pedidos de productos · {pedidos.length}
          </h3>
          <ol className="mt-1 border-t border-tinta/10">
            {pedidos.map((p) => (
              <li key={p.codigo} className="border-b border-tinta/10">
                <TarjetaPedido p={p} compacto />
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}

function Volver() {
  return (
    <Link to="/panel/clientes" className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-tinta/65 hover:text-tinta lg:hidden">
      <ArrowLeft size={16} aria-hidden />
      Clientes
    </Link>
  )
}

function Dato({ nombre, valor, alerta = false }: { nombre: string; valor: string; alerta?: boolean }) {
  return (
    <div className="border-tinta/10 px-1 py-4 [&:not(:first-child)]:sm:border-l sm:px-4 sm:first:pl-0">
      <dt className="text-xs text-tinta/50">{nombre}</dt>
      <dd className={`mt-1 font-display text-[1.6rem] leading-none ${alerta ? 'text-nogal' : 'text-tinta'}`}>{valor}</dd>
    </div>
  )
}
