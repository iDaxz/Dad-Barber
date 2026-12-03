import { Check, ChevronRight, LoaderCircle, MessageCircle, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { soles, type ApiError } from '../../lib/api'
import { celularTexto, haceCuanto, panelPost, usePanel, usePanelGet, type EstadoPedido, type PedidoPanel } from '../../lib/panel'
import { Miniatura } from './Servicios'
import { Cargando, ErrorCarga } from './ui'

/*
 * Pedidos de productos. El cliente deja su nombre y celular en la ficha del producto, el pedido llega aquí
 * con su código y luego el cliente escribe por WhatsApp con ese mismo código. El local responde, lo separa
 * (sale del stock) y lo marca como entregado cuando lo recogen.
 */

type Grupo = 'nuevos' | 'separados' | 'cerrados'

const GRUPOS: { id: Grupo; nombre: string; ayuda: string; estados: EstadoPedido[] }[] = [
  {
    id: 'nuevos',
    nombre: 'Por atender',
    ayuda: 'Respóndele por WhatsApp y sepáralo: al separarlo se descuenta del stock de la web.',
    estados: ['NUEVO'],
  },
  { id: 'separados', nombre: 'Separados', ayuda: 'Apartados en el local, esperando que los recojan.', estados: ['SEPARADO'] },
  { id: 'cerrados', nombre: 'Cerrados', ayuda: 'Entregados y cancelados de los últimos 30 días.', estados: ['ENTREGADO', 'CANCELADO'] },
]

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function Pedidos() {
  const { version } = usePanel()
  const datos = usePanelGet<PedidoPanel[]>('/pedidos', version)
  const [elegido, setElegido] = useState<Grupo | null>(null)
  const [busqueda, setBusqueda] = useState('')

  const lista = datos.datos ?? []
  const cuenta = useMemo(
    () => Object.fromEntries(GRUPOS.map((g) => [g.id, lista.filter((p) => g.estados.includes(p.estado)).length])) as Record<Grupo, number>,
    [lista],
  )
  // Abre donde hay trabajo (primero los nuevos, si no los separados) y ahí se queda: si cambiara solo al
  // separar el último, el botón "Entregado" quedaría justo bajo el dedo y un doble toque lo marcaría
  const inicial: Grupo = cuenta.nuevos || !cuenta.separados ? 'nuevos' : 'separados'
  const grupo: Grupo = elegido ?? inicial
  useEffect(() => {
    if (datos.datos && elegido === null) setElegido(inicial)
  }, [datos.datos, elegido, inicial])
  const g = GRUPOS.find((x) => x.id === grupo)!

  const q = sinTildes(busqueda.trim())
  const digitos = busqueda.replace(/\D/g, '')
  // Al buscar (por ejemplo, el código que llegó por WhatsApp) se busca en todos los grupos
  const visibles = q
    ? lista.filter(
        (p) =>
          sinTildes(p.codigo).includes(q) ||
          sinTildes(p.cliente).includes(q) ||
          sinTildes(p.producto).includes(q) ||
          (digitos.length >= 3 && p.celular.includes(digitos)),
      )
    : lista.filter((p) => g.estados.includes(p.estado))

  return (
    <div>
      <header>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">Pedidos</h1>
        <p className="mt-2 max-w-[60ch] text-tinta/65">
          Llegan desde la ficha de cada producto. El cliente te escribe por WhatsApp con el mismo código.
        </p>
      </header>

      <div className="mt-8 max-w-[56rem]">
        <label className="relative block">
          <span className="sr-only">Buscar por código, nombre, producto o celular</span>
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta/40" aria-hidden />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Código, nombre o celular"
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

        {!q && (
          <>
            <div role="group" aria-label="Grupos" className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
              {GRUPOS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={grupo === x.id}
                  onClick={() => setElegido(x.id)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 px-3 text-sm font-semibold transition-colors ${
                    grupo === x.id ? 'bg-tinta text-crema' : 'border border-tinta/15 text-tinta/70 hover:border-tinta/40'
                  }`}
                >
                  {x.nombre}
                  <span
                    className={`tabular font-mono text-xs ${
                      grupo === x.id ? 'text-crema/60' : x.id === 'nuevos' && cuenta.nuevos ? 'font-bold text-nogal' : 'text-tinta/40'
                    }`}
                  >
                    {cuenta[x.id] ?? 0}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-tinta/55">{g.ayuda}</p>
          </>
        )}

        <div className="mt-4">
          {datos.estado === 'error' && !datos.datos && <ErrorCarga error={datos.error} reintentar={datos.reintentar} />}
          {datos.estado === 'cargando' && !datos.datos && <Cargando texto="Cargando los pedidos…" />}
          {datos.datos && visibles.length === 0 && (
            <p className="border-y border-tinta/10 py-10 text-center text-sm text-tinta/55">
              {q
                ? 'Ningún pedido coincide con esa búsqueda.'
                : lista.length === 0
                  ? 'Todavía no hay pedidos. Cuando alguien pida un producto en la web, aparece aquí al momento.'
                  : grupo === 'nuevos'
                    ? 'Nada por atender. Todo al día.'
                    : grupo === 'separados'
                      ? 'No hay pedidos esperando que los recojan.'
                      : 'Nada cerrado en los últimos 30 días.'}
            </p>
          )}
          {visibles.length > 0 && (
            <ul className="border-t border-tinta/10">
              {visibles.map((p) => (
                <li key={p.codigo} className="border-b border-tinta/10">
                  <TarjetaPedido p={p} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

const ESTADO_TEXTO: Record<EstadoPedido, string> = {
  NUEVO: 'Por atender',
  SEPARADO: 'Separado',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
}

const CHIP: Record<EstadoPedido, string> = {
  NUEVO: 'bg-roble text-tinta',
  SEPARADO: 'bg-tinta text-crema',
  ENTREGADO: 'bg-tinta/8 text-tinta/70',
  CANCELADO: 'bg-tinta/8 text-tinta/55 line-through decoration-tinta/40',
}

export function EstadoPedidoChip({ estado }: { estado: EstadoPedido }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1 whitespace-nowrap px-2 text-xs font-semibold ${CHIP[estado]}`}>
      {estado === 'ENTREGADO' && <Check size={12} strokeWidth={2.5} aria-hidden />}
      {ESTADO_TEXTO[estado]}
    </span>
  )
}

/** Lo que el local le escribe al cliente según cómo va su pedido. */
function mensajeAlCliente(p: PedidoPanel) {
  const nombre = p.cliente.split(' ')[0]
  const que = `${p.producto} × ${p.cantidad} (${soles(p.total)})`
  if (p.estado === 'SEPARADO') {
    return `Hola ${nombre}, somos Dad Barber. Tu pedido ${p.codigo}, ${que}, ya está separado. Te esperamos en la barbería, en Barranco. Pagas al recogerlo: efectivo, tarjeta, Yape o Plin.`
  }
  return `Hola ${nombre}, somos Dad Barber. Recibimos tu pedido ${p.codigo}: ${que}. ¿Cuándo te queda pasar a recogerlo?`
}

/** Un pedido con todo lo necesario para atenderlo. compacto = en la ficha del cliente (sin enlace a la ficha). */
export function TarjetaPedido({ p, compacto = false }: { p: PedidoPanel; compacto?: boolean }) {
  const { refrescar } = usePanel()
  const [enviando, setEnviando] = useState<EstadoPedido | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cancelando, setCancelando] = useState(false)
  const abierto = p.estado === 'NUEVO' || p.estado === 'SEPARADO'
  const principal: EstadoPedido | null = p.estado === 'NUEVO' ? 'SEPARADO' : p.estado === 'SEPARADO' ? 'ENTREGADO' : null
  const faltaStock = p.estado === 'NUEVO' && p.stock < p.cantidad

  const cambiar = async (estado: EstadoPedido) => {
    setEnviando(estado)
    setError(null)
    try {
      await panelPost(`/pedidos/${p.codigo}/estado`, { estado })
      setCancelando(false)
      refrescar()
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setEnviando(null)
    }
  }

  return (
    <div className={`flex gap-4 py-4 ${compacto ? '' : 'pl-1 pr-1'}`}>
      <Miniatura foto={p.foto} apagada={!abierto} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className={`font-semibold leading-snug ${p.estado === 'CANCELADO' ? 'text-tinta/55' : ''}`}>
            {p.producto}
            <span className="tabular font-mono font-normal text-tinta/60"> × {p.cantidad}</span>
          </p>
          <p className="tabular shrink-0 font-mono text-lg leading-tight">{soles(p.total)}</p>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-tinta/60">
          {!compacto && (
            <>
              {p.esCliente ? (
                <Link to={`/panel/clientes/${p.celular}`} className="inline-flex items-center font-semibold text-tinta hover:underline">
                  {p.cliente}
                  <ChevronRight size={14} aria-hidden />
                </Link>
              ) : (
                <span className="font-semibold text-tinta">{p.cliente}</span>
              )}
              <span className="tabular font-mono">{celularTexto(p.celular)}</span>
              <span aria-hidden>·</span>
            </>
          )}
          <span className="tabular font-mono text-tinta/50">{p.codigo}</span>
          <span aria-hidden>·</span>
          <span>{haceCuanto(p.creado)}</span>
          {(!abierto || compacto) && <EstadoPedidoChip estado={p.estado} />}
        </p>
        {faltaStock && (
          <p className="mt-2 text-sm font-semibold text-nogal">
            {p.stock === 0 ? 'El stock de la web está en 0.' : `En la web solo quedan ${p.stock}.`} Revisa el estante antes de confirmarle.
          </p>
        )}

        {abierto && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {principal && !cancelando && (
              <button
                type="button"
                disabled={enviando !== null}
                onClick={() => void cambiar(principal)}
                className="inline-flex min-h-10 items-center gap-2 bg-tinta px-4 text-sm font-semibold text-crema transition-colors hover:bg-nogal disabled:cursor-not-allowed disabled:opacity-40"
              >
                {enviando === principal && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
                {principal === 'SEPARADO' ? 'Separar' : 'Entregado'}
              </button>
            )}
            {!cancelando && (
              <a
                href={`https://wa.me/51${p.celular}?text=${encodeURIComponent(mensajeAlCliente(p))}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-2 border border-tinta/20 px-4 text-sm font-semibold hover:border-tinta"
              >
                <MessageCircle size={15} aria-hidden />
                {p.estado === 'SEPARADO' ? 'Avisarle' : 'Responder'}
              </a>
            )}
            {p.estado === 'NUEVO' && !cancelando && (
              <button
                type="button"
                disabled={enviando !== null}
                onClick={() => void cambiar('ENTREGADO')}
                className="inline-flex min-h-10 items-center gap-2 px-2 text-sm font-semibold text-tinta/70 underline decoration-tinta/25 underline-offset-4 hover:text-tinta disabled:opacity-40"
              >
                {enviando === 'ENTREGADO' && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
                Ya lo recogió
              </button>
            )}
            {cancelando ? (
              <span className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirmar cancelación">
                <span className="text-sm">
                  ¿Cancelar el pedido?{p.estado === 'SEPARADO' ? ` Vuelve${p.cantidad > 1 ? 'n' : ''} ${p.cantidad} al stock.` : ''}
                </span>
                <button
                  type="button"
                  disabled={enviando !== null}
                  onClick={() => void cambiar('CANCELADO')}
                  className="inline-flex min-h-10 items-center gap-2 bg-nogal px-4 text-sm font-semibold text-crema hover:bg-tinta disabled:opacity-40"
                >
                  {enviando === 'CANCELADO' && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
                  Sí, cancelar
                </button>
                <button type="button" onClick={() => setCancelando(false)} className="min-h-10 px-2 text-sm font-semibold text-tinta/70 hover:text-tinta">
                  No
                </button>
              </span>
            ) : (
              <button
                type="button"
                disabled={enviando !== null}
                onClick={() => setCancelando(true)}
                className="min-h-10 px-2 text-sm font-semibold text-tinta/55 hover:text-nogal disabled:opacity-40"
              >
                Cancelar
              </button>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2 text-sm text-nogal">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
