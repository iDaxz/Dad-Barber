import { Mail, MessageCircle, Phone, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useEscritorio } from './Hoja'
import { soles } from '../../lib/api'
import { celularTexto, haceCuanto, hora, usePanel, usePanelGet, type Cita } from '../../lib/panel'
import { AccionesCita, Cargando, ErrorCarga, EstadoChip } from './ui'
import { fechaTitulo } from './formato'

const EASE = [0.16, 1, 0.3, 1] as const
const ENFOCABLES = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])'

/**
 * Ventana emergente con todo lo de una cita. Se cierra con Esc, con la X o tocando fuera.
 * Mientras está abierta la página de atrás no se mueve y el foco no sale de la ventana.
 */
export function DetalleCita({ codigo, fecha, onCerrar }: { codigo: string | null; fecha: string | null; onCerrar: () => void }) {
  const reduce = useReducedMotion()
  const escritorio = useEscritorio()
  const abierta = Boolean(codigo && fecha)

  // Bloquear el scroll de atrás y devolver el foco a donde estaba al cerrar
  useEffect(() => {
    if (!abierta) return
    const antes = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      antes?.focus?.()
    }
  }, [abierta])

  const fuera = reduce
    ? { opacity: 0 }
    : escritorio
      ? { opacity: 0, scale: 0.96, y: 12 }
      : { y: '100%' }
  const dentro = reduce ? { opacity: 1 } : escritorio ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }

  return (
    <AnimatePresence>
      {codigo && fecha && (
        <div key="detalle" className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onCerrar}
            className="absolute inset-0 bg-tinta/55 backdrop-blur-[2px]"
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="detalle-titulo"
            initial={fuera}
            animate={dentro}
            exit={{ ...fuera, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            transition={{ duration: escritorio ? 0.35 : 0.45, ease: EASE }}
            className="relative flex max-h-[92dvh] w-full flex-col bg-crema text-tinta shadow-[0_30px_80px_rgba(20,16,13,0.35)] md:max-h-[min(88dvh,46rem)] md:min-h-[26rem] md:max-w-[46rem]"
          >
            <Contenido codigo={codigo} fecha={fecha} onCerrar={onCerrar} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

function Contenido({ codigo, fecha, onCerrar }: { codigo: string; fecha: string; onCerrar: () => void }) {
  const { version } = usePanel()
  const datos = usePanelGet<Cita[]>(`/citas?desde=${fecha}&hasta=${fecha}`, version)
  // Tras un cambio de estado, mostrar la respuesta al instante (antes de recargar)
  const [local, setLocal] = useState<Cita | null>(null)
  const delServidor = datos.datos?.find((c) => c.codigo === codigo) ?? null
  const c = datos.estado !== 'listo' && local?.codigo === codigo ? local : (delServidor ?? local)
  const caja = useRef<HTMLDivElement>(null)
  const cerrar = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cerrar.current?.focus()
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])

  // El Tab da la vuelta dentro de la ventana
  const atraparFoco = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab' || !caja.current) return
    const lista = [...caja.current.querySelectorAll<HTMLElement>(ENFOCABLES)]
    if (!lista.length) return
    const primero = lista[0]
    const ultimo = lista[lista.length - 1]
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault()
      primero.focus()
    }
  }

  return (
    <div ref={caja} onKeyDown={atraparFoco} className="flex min-h-0 flex-1 flex-col">
      {/* Agarradera visual en celular */}
      <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 bg-tinta/15 md:hidden" />

      <header className="flex items-center justify-between gap-4 px-6 pb-2 pt-3 md:px-8 md:pt-5">
        <div className="flex items-center gap-3">
          <p className="tabular font-mono text-sm text-tinta/55">{codigo}</p>
          {c && <EstadoChip estado={c.estado} />}
        </div>
        <button
          ref={cerrar}
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar detalle"
          className="-mr-2 grid size-10 place-items-center text-tinta/70 transition-colors hover:bg-tinta/5 hover:text-tinta"
        >
          <X size={20} aria-hidden />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6 md:px-8 md:pb-8">
        {!c && datos.estado === 'cargando' && (
          <div className="py-16">
            <Cargando />
          </div>
        )}
        {!c && datos.estado === 'error' && <ErrorCarga error={datos.error} reintentar={datos.reintentar} />}
        {!c && datos.estado === 'listo' && <p className="py-10 text-tinta/70">No encontramos esta cita en el día indicado.</p>}
        {c && (
          <div className="md:grid md:grid-cols-[1.1fr_1fr] md:gap-10">
            {/* Quién y cuándo */}
            <div>
              <h2 id="detalle-titulo" className="mt-2 font-display text-3xl leading-tight md:text-[2.4rem]">
                {c.cliente}
              </h2>
              <p className="mt-3 text-tinta/70">{fechaTitulo(c.inicio.slice(0, 10))}</p>
              <p className="tabular mt-1 font-mono text-2xl font-semibold">
                {hora(c.inicio)}
                <span className="font-normal text-tinta/40"> – {hora(c.fin)}</span>
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/51${c.celular}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 bg-tinta px-4 text-sm font-semibold text-crema transition-colors hover:bg-nogal"
                >
                  <MessageCircle size={16} aria-hidden />
                  WhatsApp
                </a>
                <a
                  href={`tel:+51${c.celular}`}
                  className="inline-flex min-h-10 items-center gap-2 border border-tinta/20 px-4 text-sm font-semibold transition-colors hover:border-tinta"
                >
                  <Phone size={16} aria-hidden />
                  Llamar
                </a>
                {c.correo && (
                  <a
                    href={`mailto:${c.correo}`}
                    className="inline-flex min-h-10 items-center gap-2 border border-tinta/20 px-4 text-sm font-semibold transition-colors hover:border-tinta"
                  >
                    <Mail size={16} aria-hidden />
                    Correo
                  </a>
                )}
              </div>

              {c.nota && (
                <div className="mt-6 bg-roble/15 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-nogal">Nota del cliente</p>
                  <p className="mt-1">{c.nota}</p>
                </div>
              )}
            </div>

            {/* Los datos de la reserva */}
            <dl className="mt-8 divide-y divide-tinta/10 border-y border-tinta/10 text-[0.95rem] md:mt-2">
              <Dato k="Servicio" v={`${c.servicio}${c.extra ? ` + ${c.extra.toLowerCase()}` : ''}`} />
              <Dato k="Barbero" v={c.barbero} />
              <Dato k="Duración" v={`${c.minutos} min`} />
              <Dato k="Celular" v={celularTexto(c.celular)} mono />
              {c.correo && <Dato k="Correo" v={c.correo} />}
              <Dato k="Reservó" v={haceCuanto(c.creado)} />
              <div className="flex items-baseline justify-between gap-6 py-4">
                <dt className="font-semibold">Total</dt>
                <dd className="tabular font-mono text-xl font-semibold">{soles(c.precio)}</dd>
              </div>
            </dl>
          </div>
        )}
      </div>

      {/* Acciones fijas abajo para que siempre estén a mano */}
      {c && c.siguientes.length > 0 && (
        <footer className="shrink-0 border-t border-tinta/10 bg-tinta/[0.03] px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8">
          <p className="mb-3 text-sm font-semibold text-tinta/70">Cambiar estado</p>
          <AccionesCita cita={c} onCambio={setLocal} />
        </footer>
      )}
    </div>
  )
}

function Dato({ k, v, mono = false }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-6 py-3">
      <dt className="shrink-0 text-tinta/60">{k}</dt>
      <dd className={`min-w-0 break-words text-right font-semibold ${mono ? 'tabular font-mono' : ''}`}>{v}</dd>
    </div>
  )
}
