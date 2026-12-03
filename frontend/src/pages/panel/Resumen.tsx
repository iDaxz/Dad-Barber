import { ArrowDownRight, ArrowRight, ArrowUpRight, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { soles } from '../../lib/api'
import { usePanel, usePanelGet, type PeriodoResumen, type Resumen as Datos } from '../../lib/panel'
import { nombreMes, numeroDia } from '../../lib/reserva'
import { Cargando, ErrorCarga } from './ui'

/*
 * Resumen: cómo le fue a la barbería en la semana o el mes, comparado con el mismo tramo del período anterior.
 * Primero lo que entró y las citas (números grandes); debajo, quién atendió, qué se pide más y qué días se llenan.
 * Todo sale de lo que se marcó en el panel, por eso avisa si hay citas pasadas sin marcar.
 */

const PERIODOS: { id: PeriodoResumen; nombre: string; anterior: string }[] = [
  { id: 'semana', nombre: 'Esta semana', anterior: 'la semana pasada' },
  { id: 'mes', nombre: 'Este mes', anterior: 'el mes pasado' },
  { id: 'mes-pasado', nombre: 'Mes pasado', anterior: 'el mes anterior' },
]

const DIAS = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const DIAS_LARGO = ['', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado', 'el domingo']

/** "3 al 25 de noviembre" o "27 de octubre al 2 de noviembre" */
function rango(desde: string, hasta: string) {
  if (desde === hasta) return `${numeroDia(desde)} de ${nombreMes(desde)}`
  return nombreMes(desde) === nombreMes(hasta)
    ? `${numeroDia(desde)} al ${numeroDia(hasta)} de ${nombreMes(hasta)}`
    : `${numeroDia(desde)} de ${nombreMes(desde)} al ${numeroDia(hasta)} de ${nombreMes(hasta)}`
}

export default function Resumen() {
  const { version } = usePanel()
  const [periodo, setPeriodo] = useState<PeriodoResumen>('semana')
  const datos = usePanelGet<Datos>(`/resumen?periodo=${periodo}`, version)
  const p = PERIODOS.find((x) => x.id === periodo)!
  const r = datos.datos?.periodo === periodo ? datos.datos : undefined

  return (
    <div className="max-w-[64rem]">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">Resumen</h1>
          <p className="mt-2 text-tinta/65">{r ? `Del ${rango(r.desde, r.hasta)}.` : 'Cómo va la barbería.'}</p>
        </div>
        <div role="radiogroup" aria-label="Período" className="flex gap-1.5">
          {PERIODOS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={periodo === x.id}
              onClick={() => setPeriodo(x.id)}
              className={`min-h-10 px-3 text-sm font-semibold transition-colors ${
                periodo === x.id ? 'bg-tinta text-crema' : 'border border-tinta/15 text-tinta/70 hover:border-tinta/40'
              }`}
            >
              {x.nombre}
            </button>
          ))}
        </div>
      </header>

      {datos.estado === 'error' && !r && (
        <div className="mt-8">
          <ErrorCarga error={datos.error} reintentar={datos.reintentar} />
        </div>
      )}
      {!r && datos.estado !== 'error' && <Cargando texto="Sacando las cuentas…" />}
      {r && <Contenido r={r} anterior={p.anterior} />}
    </div>
  )
}

function Contenido({ r, anterior }: { r: Datos; anterior: string }) {
  const c = r.citas
  const conDesenlace = c.atendidas + c.faltas
  const pctFaltas = conDesenlace ? Math.round((c.faltas / conDesenlace) * 100) : 0
  const maxBarbero = Math.max(1, ...r.barberos.map((b) => b.citas))
  const maxServicio = Math.max(1, ...r.servicios.map((s) => s.veces))
  const maxDia = Math.max(1, ...r.dias.map((d) => d.citas))
  const diaTop = r.dias.reduce((a, b) => (b.citas > a.citas ? b : a), r.dias[0])

  return (
    <>
      {c.sinMarcar > 0 && (
        <p role="status" className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 border border-nogal/30 bg-nogal/5 px-4 py-3 text-sm">
          <TriangleAlert size={16} className="shrink-0 text-nogal" aria-hidden />
          <strong>
            {c.sinMarcar === 1 ? '1 cita pasada sigue sin marcar' : `${c.sinMarcar} citas pasadas siguen sin marcar`}
          </strong>
          y no cuentan aquí: lo que entró puede ser más.
          <Link to="/panel/agenda" className="inline-flex items-center gap-1 font-semibold underline decoration-roble decoration-2 underline-offset-4">
            Marcarlas en la agenda <ArrowRight size={14} aria-hidden />
          </Link>
        </p>
      )}

      {/* Números grandes */}
      <div className="mt-7 grid gap-px bg-tinta/10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="bg-tinta p-6 text-crema sm:col-span-2 lg:col-span-1">
          <p className="text-sm text-crema/65">Lo que entró</p>
          <p className="tabular mt-2 font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-none">{soles(r.ingresos.total)}</p>
          <Cambio ahora={r.ingresos.total} antes={r.ingresosAnterior.total} anterior={anterior} oscuro />
          <dl className="mt-5 flex gap-6 border-t border-crema/15 pt-4 text-sm">
            <div>
              <dt className="text-crema/55">Citas</dt>
              <dd className="tabular mt-0.5 font-mono">{soles(r.ingresos.citas)}</dd>
            </div>
            <div>
              <dt className="text-crema/55">Productos</dt>
              <dd className="tabular mt-0.5 font-mono">{soles(r.ingresos.pedidos)}</dd>
            </div>
          </dl>
        </div>
        <Cifra titulo="Citas atendidas" valor={String(c.atendidas)}>
          <Cambio ahora={c.atendidas} antes={r.citasAnterior.atendidas} anterior={anterior} />
          {c.porVenir > 0 && <p className="mt-1 text-sm text-tinta/55">{c.porVenir} más por venir hoy</p>}
        </Cifra>
        <Cifra titulo="No vinieron" valor={String(c.faltas)} alerta={pctFaltas >= 15}>
          <p className="mt-2 text-sm text-tinta/60">
            {conDesenlace ? `${pctFaltas} % de las citas` : 'Sin citas todavía'}
            {c.canceladas > 0 && ` · ${c.canceladas} ${c.canceladas === 1 ? 'cancelada' : 'canceladas'}`}
          </p>
        </Cifra>
        <Cifra titulo="Clientes atendidos" valor={String(r.clientes.atendidos)}>
          <p className="mt-2 text-sm text-tinta/60">
            {r.clientes.atendidos
              ? `${r.clientes.nuevos} ${r.clientes.nuevos === 1 ? 'nuevo' : 'nuevos'} · ${r.clientes.volvieron} ${r.clientes.volvieron === 1 ? 'volvió' : 'volvieron'}`
              : 'Nadie todavía'}
          </p>
        </Cifra>
      </div>

      <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-2">
        {/* Por barbero */}
        <section aria-labelledby="r-barberos">
          <h2 id="r-barberos" className="font-display text-2xl">
            Por barbero
          </h2>
          <p className="mt-1 text-sm text-tinta/55">Citas atendidas y lo que generaron.</p>
          <ul className="mt-5 space-y-4">
            {r.barberos.map((b) => (
              <Barra key={b.id} nombre={b.nombre} valor={b.citas} max={maxBarbero} detalle={`${b.citas} · ${soles(b.ingresos)}`} />
            ))}
          </ul>
        </section>

        {/* Días */}
        <section aria-labelledby="r-dias">
          <h2 id="r-dias" className="font-display text-2xl">
            Días más llenos
          </h2>
          <p className="mt-1 text-sm text-tinta/55">
            {diaTop && diaTop.citas > 0
              ? `Citas por día de la semana. El que más se llena: ${DIAS_LARGO[diaTop.dia]}.`
              : 'Citas por día de la semana.'}
          </p>
          <ol className="mt-5 flex h-48 items-end gap-2 border-b border-tinta/20" aria-label="Citas por día de la semana">
            {r.dias.map((d) => (
              <li key={d.dia} className="flex h-full flex-1 flex-col items-center justify-end" title={`${DIAS[d.dia]}: ${d.citas} citas`}>
                <span className="tabular mb-1 font-mono text-sm text-tinta/70">{d.citas}</span>
                <span
                  className="w-full max-w-12 rounded-t-[4px] bg-tinta/80"
                  style={{ height: `${(d.citas / maxDia) * 100}%`, minHeight: d.citas ? 4 : 0 }}
                  aria-hidden
                />
              </li>
            ))}
          </ol>
          <div className="mt-2 flex gap-2" aria-hidden>
            {r.dias.map((d) => (
              <span key={d.dia} className="flex-1 text-center text-xs text-tinta/55">
                {DIAS[d.dia]}
              </span>
            ))}
          </div>
        </section>

        {/* Servicios */}
        <section aria-labelledby="r-servicios">
          <h2 id="r-servicios" className="font-display text-2xl">
            Lo que más se reserva
          </h2>
          {r.servicios.length ? (
            <ul className="mt-5 space-y-4">
              {r.servicios.map((s) => (
                <Barra key={s.nombre} nombre={s.nombre} valor={s.veces} max={maxServicio} detalle={`${s.veces}`} />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-tinta/55">Todavía no hay reservas en este período.</p>
          )}
        </section>

        {/* Productos */}
        <section aria-labelledby="r-productos">
          <h2 id="r-productos" className="font-display text-2xl">
            Productos vendidos
          </h2>
          {r.productos.length ? (
            <ol className="mt-4 border-t border-tinta/10">
              {r.productos.map((x) => (
                <li key={x.id} className="flex items-baseline gap-4 border-b border-tinta/10 py-3">
                  <span className="min-w-0 flex-1 font-semibold">{x.nombre}</span>
                  <span className="tabular font-mono text-sm text-tinta/60">
                    {x.unidades} {x.unidades === 1 ? 'unidad' : 'unidades'}
                  </span>
                  <span className="tabular w-20 text-right font-mono">{soles(x.total)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-tinta/55">
              Ningún pedido entregado en este período. Cuentan cuando se marcan como entregados en{' '}
              <Link to="/panel/pedidos" className="font-semibold underline decoration-roble decoration-2 underline-offset-4">
                Pedidos
              </Link>
              .
            </p>
          )}
        </section>
      </div>
    </>
  )
}

function Cifra({ titulo, valor, alerta = false, children }: { titulo: string; valor: string; alerta?: boolean; children?: ReactNode }) {
  return (
    <div className="bg-crema p-6">
      <p className="text-sm text-tinta/60">{titulo}</p>
      <p className={`tabular mt-2 font-display text-[2.6rem] leading-none ${alerta ? 'text-nogal' : 'text-tinta'}`}>{valor}</p>
      {children}
    </div>
  )
}

/** "+12 % que la semana pasada", con flecha y texto (nunca solo color). */
function Cambio({ ahora, antes, anterior, oscuro = false }: { ahora: number; antes: number; anterior: string; oscuro?: boolean }) {
  const suave = oscuro ? 'text-crema/60' : 'text-tinta/55'
  if (!antes && !ahora) return null
  if (!antes) return <p className={`mt-2 text-sm ${suave}`}>En {anterior} no hubo.</p>
  const pct = Math.round(((ahora - antes) / antes) * 100)
  if (pct === 0) return <p className={`mt-2 text-sm ${suave}`}>Igual que {anterior}.</p>
  const Flecha = pct > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <p className={`mt-2 inline-flex items-center gap-1 text-sm ${suave}`}>
      <Flecha size={15} aria-hidden className={oscuro ? 'text-roble' : 'text-tinta'} />
      <span className={`tabular font-semibold ${oscuro ? 'text-crema' : 'text-tinta'}`}>
        {pct > 0 ? '+' : '−'}
        {Math.abs(pct)} %
      </span>
      que {anterior}
    </p>
  )
}

/** Barra horizontal: nombre, barra proporcional al mayor y el valor escrito al lado. */
function Barra({ nombre, valor, max, detalle }: { nombre: string; valor: number; max: number; detalle: string }) {
  return (
    <li className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 sm:grid-cols-[9rem_1fr_auto]" title={`${nombre}: ${detalle}`}>
      <span className="truncate text-sm font-semibold">{nombre}</span>
      <span className="h-3 bg-tinta/[0.06]" aria-hidden>
        <span className="block h-full rounded-r-[4px] bg-tinta/80" style={{ width: `${(valor / max) * 100}%` }} />
      </span>
      <span className="tabular text-right font-mono text-sm text-tinta/70">{detalle}</span>
    </li>
  )
}
