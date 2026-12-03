import { Fragment, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { soles } from '../../lib/api'
import { ACTIVOS, ahoraLimaMinutos, hora, minutosDelDia, usePanel, usePanelGet, type BarberoPanel, type Cita } from '../../lib/panel'
import { hoyLima } from '../../lib/reserva'
import { AccionesCita, Cargando, ErrorCarga, EstadoChip, FiltroBarberos, NavFecha } from './ui'
import { fechaTitulo } from './formato'

/*
 * Hoy: las citas de un día en orden de hora. Arriba, el resumen (cuántas, por atender, en el local
 * y lo que se espera cobrar). Cada fila tiene el siguiente paso a mano; al tocarla se abre el detalle.
 * Viendo el día de hoy, una línea marca la hora actual.
 */

function useMinutoActual() {
  const [m, setM] = useState(ahoraLimaMinutos)
  useEffect(() => {
    const t = window.setInterval(() => setM(ahoraLimaMinutos()), 30_000)
    return () => window.clearInterval(t)
  }, [])
  return m
}

function Resumen({ citas }: { citas: Cita[] }) {
  const activas = citas.filter((c) => c.estado !== 'CANCELADA')
  const porAtender = citas.filter((c) => c.estado === 'CONFIRMADA').length
  const enLocal = citas.filter((c) => c.estado === 'LLEGO').length
  const total = citas
    .filter((c) => ACTIVOS.includes(c.estado) || c.estado === 'COMPLETADA')
    .reduce((s, c) => s + c.precio, 0)
  const datos = [
    { k: 'Citas', v: String(activas.length) },
    { k: 'Por atender', v: String(porAtender) },
    { k: 'En el local', v: String(enLocal) },
    { k: 'A cobrar', v: soles(total) },
  ]
  return (
    <dl className="grid grid-cols-2 border-y border-tinta/15 sm:grid-cols-4">
      {datos.map((d, i) => (
        <div key={d.k} className={`px-1 py-4 sm:px-5 ${i % 2 ? 'border-l border-tinta/15 pl-4' : ''} ${i > 1 ? 'border-t border-tinta/15 sm:border-t-0' : ''} ${i === 2 ? 'sm:border-l' : ''}`}>
          <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-tinta/55">{d.k}</dt>
          <dd className="tabular mt-1 font-display text-3xl text-tinta">{d.v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Fila({ c }: { c: Cita }) {
  const { abrirCita } = usePanel()
  const apagada = c.estado === 'CANCELADA' || c.estado === 'NO_ASISTIO'
  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        onClick={() => abrirCita(c.codigo, c.inicio.slice(0, 10))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            abrirCita(c.codigo, c.inicio.slice(0, 10))
          }
        }}
        aria-label={`${hora(c.inicio)}, ${c.cliente}, ${c.servicio} con ${c.barbero}. Ver detalle`}
        className={`grid cursor-pointer grid-cols-[4.25rem_1fr] gap-x-4 gap-y-3 border-b border-tinta/10 px-1 py-4 transition-colors hover:bg-tinta/[0.04] sm:grid-cols-[5.5rem_1fr_auto] sm:items-center sm:px-3 ${
          apagada ? 'opacity-55' : ''
        }`}
      >
        <div>
          <p className="tabular font-mono text-lg font-semibold text-tinta">{hora(c.inicio)}</p>
          <p className="tabular font-mono text-xs text-tinta/50">{c.minutos} min</p>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="truncate text-[1.05rem] font-semibold text-tinta">{c.cliente}</p>
            <EstadoChip estado={c.estado} />
          </div>
          <p className="mt-1 text-sm text-tinta/70">
            {c.servicio}
            {c.extra ? ` + ${c.extra.toLowerCase()}` : ''} · con <span className="font-semibold text-tinta">{c.barbero.split(' ')[0]}</span>
            <span className="tabular ml-2 font-mono text-xs text-tinta/45">{c.codigo}</span>
          </p>
          {c.nota && <p className="mt-1 line-clamp-1 text-sm italic text-tinta/60">“{c.nota}”</p>}
        </div>
        <div className="col-span-2 sm:col-span-1" onClick={(e) => e.stopPropagation()}>
          <AccionesCita cita={c} compacto />
        </div>
      </div>
    </li>
  )
}

/** Línea de la hora actual entre las citas. */
function Ahora({ minutos }: { minutos: number }) {
  const h = `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
  return (
    <li aria-label={`Ahora, ${h}`} className="relative flex items-center gap-3 py-1">
      <span className="tabular font-mono text-xs font-semibold text-nogal">{h}</span>
      <span className="h-px flex-1 bg-nogal" />
      <span className="size-2 rotate-45 bg-nogal" aria-hidden />
    </li>
  )
}

export default function Hoy() {
  const { version } = usePanel()
  const [params, setParams] = useSearchParams()
  const hoy = hoyLima()
  const fecha = params.get('fecha') ?? hoy
  const barbero = params.get('barbero') ?? 'todos'
  const datos = usePanelGet<Cita[]>(`/citas?desde=${fecha}&hasta=${fecha}`, version)
  // Lista del panel: los ocultos solo salen si tienen citas este día
  const barberos = usePanelGet<BarberoPanel[]>('/barberos', version)
  const minuto = useMinutoActual()

  const poner = (k: string, v: string, porDefecto: string) => {
    const p = new URLSearchParams(params)
    if (v === porDefecto) p.delete(k)
    else p.set(k, v)
    setParams(p, { replace: true })
  }

  const todas = datos.datos ?? []
  const citas = barbero === 'todos' ? todas : todas.filter((c) => c.barberoId === barbero)
  const esHoy = fecha === hoy
  // Dónde va la línea de "ahora": antes de la primera cita que empieza después
  const indiceAhora = esHoy ? citas.findIndex((c) => minutosDelDia(c.inicio) > minuto) : -1

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">{esHoy ? 'Hoy' : fechaTitulo(fecha).split(' ')[0]}</h1>
          <p className="mt-2 text-tinta/65">{fechaTitulo(fecha)}</p>
        </div>
        <NavFecha fecha={fecha} paso={1} onCambio={(f) => poner('fecha', f, hoy)} />
      </header>

      <div className="mt-6">
        <Resumen citas={citas} />
      </div>

      {barberos.datos && (
        <div className="mt-6">
          <FiltroBarberos
            barberos={barberos.datos
              .filter((b) => b.activo || (datos.datos ?? []).some((c) => c.barberoId === b.id))
              .map((b) => ({ id: b.id, nombreCorto: b.nombreCorto }))}
            valor={barbero}
            onCambio={(id) => poner('barbero', id, 'todos')}
          />
        </div>
      )}

      <section aria-label="Citas del día" className="mt-6">
        {datos.estado === 'error' && !datos.datos && <ErrorCarga error={datos.error} reintentar={datos.reintentar} />}
        {datos.estado === 'cargando' && !datos.datos && <Cargando texto="Cargando las citas…" />}
        {datos.datos && citas.length === 0 && (
          <p className="border-y border-tinta/10 py-12 text-center text-tinta/60">
            {barbero === 'todos' ? 'No hay citas para este día.' : 'Este barbero no tiene citas este día.'}
          </p>
        )}
        {citas.length > 0 && (
          <ol className="border-t border-tinta/10">
            {citas.map((c, i) => (
              <Fragment key={c.codigo}>
                {i === indiceAhora && <Ahora minutos={minuto} />}
                <Fila c={c} />
              </Fragment>
            ))}
            {esHoy && indiceAhora === -1 && <Ahora minutos={minuto} />}
          </ol>
        )}
      </section>
    </div>
  )
}
