import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { HOURS } from '../../data/shop'
import { ahoraLimaMinutos, hora, minutosDelDia, usePanel, usePanelGet, type BarberoPanel, type Cita } from '../../lib/panel'
import { diaSemana, hoyLima, nombreDia, nombreMes, numeroDia, sumarDias } from '../../lib/reserva'
import { Cargando, ErrorCarga, FiltroBarberos, NavFecha } from './ui'
import { BLOQUE } from './formato'

/*
 * Agenda: la semana de lunes a sábado (el domingo está cerrado). Cada día tiene un carril por
 * barbero que atiende ese día (con su inicial arriba), así las citas a la misma hora no se tapan;
 * con un barbero elegido, ocupa todo el día.
 * En el celular se ve un día a la vez. Tocar un bloque abre el detalle de la cita.
 */

const PX_MIN = 1.15
// Rango del día según el horario del local (de la apertura más temprana al cierre más tarde)
const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3))
const ABRE = Math.min(...Object.values(HOURS).flatMap((h) => (h ? [aMin(h.open)] : [])))
const CIERRA = Math.max(...Object.values(HOURS).flatMap((h) => (h ? [aMin(h.close)] : [])))
const ALTO = (CIERRA - ABRE) * PX_MIN

/** Lunes de la semana de una fecha (ISO: lunes = 1). */
function lunesDe(f: string) {
  const d = diaSemana(f) // 0 = domingo … 6 = sábado
  return sumarDias(f, d === 0 ? -6 : 1 - d)
}

function Bloque({ c, carril, carriles }: { c: Cita; carril: number; carriles: number }) {
  const { abrirCita } = usePanel()
  const top = (minutosDelDia(c.inicio) - ABRE) * PX_MIN
  const alto = Math.max(c.minutos * PX_MIN - 2, 22)
  return (
    <button
      type="button"
      onClick={() => abrirCita(c.codigo, c.inicio.slice(0, 10))}
      aria-label={`${hora(c.inicio)}, ${c.cliente}, ${c.servicio} con ${c.barbero}. Ver detalle`}
      style={{ top, height: alto, left: `calc(${(carril / carriles) * 100}% + 2px)`, width: `calc(${100 / carriles}% - 4px)` }}
      className={`absolute overflow-hidden px-1.5 py-1 text-left text-[0.72rem] leading-tight transition-[filter] hover:brightness-95 focus-visible:z-10 ${BLOQUE[c.estado]}`}
    >
      <span className="tabular block font-mono font-semibold">{hora(c.inicio)}</span>
      {alto > 30 && <span className="block truncate font-semibold">{c.cliente.split(' ')[0]}</span>}
      {alto > 48 && <span className="block truncate opacity-75">{c.servicio}</span>}
    </button>
  )
}

export default function Agenda() {
  const { version } = usePanel()
  const [params, setParams] = useSearchParams()
  const hoy = hoyLima()
  const fecha = params.get('fecha') ?? hoy
  const barbero = params.get('barbero') ?? 'todos'
  const lunes = lunesDe(fecha)
  const dias = Array.from({ length: 6 }, (_, i) => sumarDias(lunes, i))
  const datos = usePanelGet<Cita[]>(`/citas?desde=${dias[0]}&hasta=${dias[5]}`, version)
  // Lista del panel (también los ocultos): un barbero oculto con citas esta semana sigue teniendo su carril
  const barberos = usePanelGet<BarberoPanel[]>('/barberos', version)
  const [minuto, setMinuto] = useState(ahoraLimaMinutos)
  useEffect(() => {
    const t = window.setInterval(() => setMinuto(ahoraLimaMinutos()), 60_000)
    return () => window.clearInterval(t)
  }, [])

  const poner = (k: string, v: string, porDefecto: string) => {
    const p = new URLSearchParams(params)
    if (v === porDefecto) p.delete(k)
    else p.set(k, v)
    setParams(p, { replace: true })
  }

  const lista = (barberos.datos ?? []).filter((b) => b.activo || (datos.datos ?? []).some((c) => c.barberoId === b.id))
  const carrilesDe = barbero === 'todos' ? lista.map((b) => b.id) : [barbero]
  const citas = (datos.datos ?? []).filter((c) => barbero === 'todos' || c.barberoId === barbero)
  // En el celular, el día elegido (si cae en la semana); si no, el lunes
  const diaMovil = dias.includes(fecha) ? fecha : lunes
  const horas = Array.from({ length: Math.floor((CIERRA - ABRE) / 60) + 1 }, (_, i) => ABRE + i * 60)
  const titulo =
    nombreMes(dias[0]) === nombreMes(dias[5])
      ? `${numeroDia(dias[0])} al ${numeroDia(dias[5])} de ${nombreMes(dias[5])}`
      : `${numeroDia(dias[0])} de ${nombreMes(dias[0])} al ${numeroDia(dias[5])} de ${nombreMes(dias[5])}`

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">Agenda</h1>
          <p className="mt-2 text-tinta/65">Semana del {titulo}</p>
        </div>
        <NavFecha
          fecha={fecha}
          paso={7}
          etiqueta="Esta semana"
          onCambio={(f) => poner('fecha', f, hoy)}
        />
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        {barberos.datos && (
          <FiltroBarberos
            barberos={lista.map((b) => ({ id: b.id, nombreCorto: b.nombreCorto }))}
            valor={barbero}
            onCambio={(id) => poner('barbero', id, 'todos')}
          />
        )}
      </div>

      {/* Días en el celular */}
      <div className="mt-5 grid grid-cols-6 gap-1 md:hidden" role="tablist" aria-label="Día">
        {dias.map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={d === diaMovil}
            onClick={() => poner('fecha', d, hoy)}
            className={`flex min-h-12 flex-col items-center justify-center text-xs ${
              d === diaMovil ? 'bg-tinta text-crema' : 'border border-tinta/15 text-tinta'
            }`}
          >
            <span className="font-semibold capitalize">{nombreDia(d).slice(0, 3)}</span>
            <span className="tabular font-mono">{numeroDia(d)}</span>
          </button>
        ))}
      </div>

      <div className="relative mt-5">
        {datos.estado === 'error' && !datos.datos && <ErrorCarga error={datos.error} reintentar={datos.reintentar} />}
        {datos.estado === 'cargando' && !datos.datos && <Cargando texto="Cargando la semana…" />}
        {datos.datos && carrilesDe.length > 0 && (
          <div className="flex border-t border-tinta/15">
            {/* Eje de horas */}
            <div className={`w-12 shrink-0 ${barbero === 'todos' ? 'pt-[3.75rem]' : 'pt-10'}`} aria-hidden>
              <div className="relative" style={{ height: ALTO }}>
                {horas.map((m) => (
                  <span key={m} className="tabular absolute -translate-y-1/2 font-mono text-[0.68rem] text-tinta/50" style={{ top: (m - ABRE) * PX_MIN }}>
                    {String(m / 60).padStart(2, '0')}:00
                  </span>
                ))}
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 md:grid-cols-6">
              {dias.map((d) => {
                const delDia = citas.filter((c) => c.inicio.startsWith(d))
                const esHoy = d === hoy
                // Carriles del día: solo los barberos que atienden ese día (y los que ya tienen cita)
                const iso = diaSemana(d) === 0 ? 7 : diaSemana(d)
                const carriles =
                  barbero === 'todos'
                    ? lista.filter((b) => (b.activo && b.dias.includes(iso)) || delDia.some((c) => c.barberoId === b.id)).map((b) => b.id)
                    : carrilesDe
                return (
                  <section key={d} aria-label={`${nombreDia(d)} ${numeroDia(d)}`} className={`border-l border-tinta/10 ${d === diaMovil ? '' : 'hidden md:block'}`}>
                    <h2 className={`flex h-10 items-center justify-center gap-1.5 border-b border-tinta/10 text-sm ${esHoy ? 'font-semibold text-tinta' : 'text-tinta/65'}`}>
                      <span className="capitalize">{nombreDia(d).slice(0, 3)}</span>
                      <span className={`tabular font-mono ${esHoy ? 'bg-tinta px-1.5 text-crema' : ''}`}>{numeroDia(d)}</span>
                      {delDia.length > 0 && <span className="text-xs text-tinta/45">· {delDia.filter((c) => c.estado !== 'CANCELADA').length}</span>}
                    </h2>
                    {/* Inicial de cada carril */}
                    {barbero === 'todos' && (
                      <div className="flex h-5 border-b border-tinta/10" aria-hidden>
                        {carriles.map((id) => (
                          <span key={id} title={lista.find((b) => b.id === id)?.nombreCorto} className="flex-1 text-center text-[0.65rem] font-semibold uppercase leading-5 tracking-wider text-tinta/45">
                            {lista.find((b) => b.id === id)?.nombreCorto.slice(0, 3)}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="relative" style={{ height: ALTO }}>
                      {carriles.length === 0 && (
                        <p className="absolute inset-x-0 top-6 text-center text-xs text-tinta/45">Nadie atiende</p>
                      )}
                      {/* Líneas de cada hora */}
                      {horas.map((m) => (
                        <span key={m} aria-hidden className="absolute inset-x-0 border-t border-tinta/[0.07]" style={{ top: (m - ABRE) * PX_MIN }} />
                      ))}
                      {/* Carriles por barbero */}
                      {carriles.length > 1 &&
                        carriles.slice(1).map((_, i) => (
                          <span key={i} aria-hidden className="absolute inset-y-0 border-l border-dashed border-tinta/10" style={{ left: `${((i + 1) / carriles.length) * 100}%` }} />
                        ))}
                      {delDia.map((c) => (
                        <Bloque key={c.codigo} c={c} carril={Math.max(0, carriles.indexOf(c.barberoId))} carriles={Math.max(1, carriles.length)} />
                      ))}
                      {esHoy && minuto >= ABRE && minuto <= CIERRA && (
                        <span aria-hidden className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-nogal" style={{ top: (minuto - ABRE) * PX_MIN }}>
                          <span className="absolute -left-1 -top-[5px] size-2 rotate-45 bg-nogal" />
                        </span>
                      )}
                    </div>
                  </section>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
