import { Bell, MessageCircle, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ApiError } from '../../lib/api'
import { haceCuanto, panelPost, usePanel, type Aviso, type Bandeja } from '../../lib/panel'

/* Campana con los avisos de citas y pedidos nuevos, y el aviso flotante que aparece cuando llega uno. */

/** Abre lo que anuncia el aviso: la cita (en su ventana) o la lista de pedidos. */
function useAbrirAviso() {
  const { abrirCita } = usePanel()
  const navigate = useNavigate()
  return (a: Aviso) => {
    if (a.tipo === 'PEDIDO_NUEVO') navigate('/panel/pedidos')
    else if (a.codigo && a.fecha) abrirCita(a.codigo, a.fecha)
  }
}

const WHATSAPP_TEXTO: Record<Aviso['whatsapp'], string | null> = {
  ENVIADO: 'También llegó al WhatsApp del local',
  FALLO: 'No llegó al WhatsApp del local',
  PENDIENTE: 'Enviando al WhatsApp del local…',
  DESACTIVADO: null,
}

export function Campana({ bandeja, onLeidos, oscuro = false }: { bandeja: Bandeja | null; onLeidos: () => void; oscuro?: boolean }) {
  const abrir = useAbrirAviso()
  const [abierta, setAbierta] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const caja = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const sinLeer = bandeja?.sinLeer ?? 0

  // Cerrar al tocar fuera o con Esc
  useEffect(() => {
    if (!abierta) return
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierta(false)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAbierta(false)
      boton.current?.focus()
    }
    document.addEventListener('pointerdown', fuera)
    window.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      window.removeEventListener('keydown', tecla)
    }
  }, [abierta])

  const marcar = async () => {
    setError(null)
    try {
      await panelPost('/avisos/leidos')
      onLeidos()
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  return (
    <div ref={caja} className="relative">
      <button
        ref={boton}
        type="button"
        aria-expanded={abierta}
        aria-label={sinLeer ? `Avisos, ${sinLeer} sin leer` : 'Avisos'}
        onClick={() => setAbierta((v) => !v)}
        className={`relative grid size-11 place-items-center transition-colors ${oscuro ? 'text-crema hover:bg-crema/10' : 'text-tinta hover:bg-tinta/5'}`}
      >
        <Bell size={20} strokeWidth={1.75} aria-hidden />
        {sinLeer > 0 && (
          <span className="tabular absolute right-1 top-1 grid min-w-5 place-items-center bg-roble px-1 font-mono text-[0.68rem] font-bold leading-5 text-tinta">
            {sinLeer > 9 ? '9+' : sinLeer}
          </span>
        )}
      </button>

      {abierta && (
        <div className="absolute right-0 top-full z-40 mt-2 w-[min(24rem,calc(100vw-2rem))] border border-tinta/15 bg-crema text-tinta shadow-[0_20px_50px_rgba(20,16,13,0.25)]">
          <div className="flex items-center justify-between border-b border-tinta/10 px-4 py-3">
            <p className="font-semibold">Avisos</p>
            {sinLeer > 0 && (
              <button type="button" onClick={() => void marcar()} className="text-sm font-semibold underline decoration-roble decoration-2 underline-offset-4">
                Marcar todo como leído
              </button>
            )}
          </div>
          {error && <p role="alert" className="px-4 py-2 text-sm text-nogal">{error}</p>}
          {!bandeja?.avisos.length ? (
            <p className="px-4 py-8 text-center text-sm text-tinta/60">Todavía no hay avisos. Cada cita o pedido nuevo aparece aquí.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-tinta/10 overflow-y-auto">
              {bandeja.avisos.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    disabled={!a.codigo}
                    onClick={() => {
                      abrir(a)
                      setAbierta(false)
                    }}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-tinta/[0.04] ${a.leido ? '' : 'bg-roble/10'}`}
                  >
                    <span aria-hidden className={`mt-1.5 size-2 shrink-0 rotate-45 ${a.leido ? 'bg-transparent' : 'bg-roble'}`} />
                    <span className="min-w-0">
                      <span className="block text-sm leading-snug">{a.texto}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-tinta/55">
                        {haceCuanto(a.creado)}
                        {WHATSAPP_TEXTO[a.whatsapp] && (
                          <span className={`inline-flex items-center gap-1 ${a.whatsapp === 'FALLO' ? 'font-semibold text-nogal' : ''}`}>
                            <MessageCircle size={12} aria-hidden />
                            {WHATSAPP_TEXTO[a.whatsapp]}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/** Aviso flotante abajo a la derecha cuando entra una cita o un pedido; se va solo a los 10 s. */
export function AvisoFlotante({ aviso, onCerrar }: { aviso: Aviso | null; onCerrar: () => void }) {
  const abrir = useAbrirAviso()
  useEffect(() => {
    if (!aviso) return
    const t = window.setTimeout(onCerrar, 10_000)
    return () => window.clearTimeout(t)
  }, [aviso, onCerrar])

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-end md:bottom-6 md:right-6 md:left-auto">
      <AnimatePresence>
        {aviso && (
          <motion.div
            key={aviso.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto w-full max-w-sm border border-roble/30 bg-ebano p-4 text-crema shadow-[0_20px_50px_rgba(20,16,13,0.35)]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="flex gap-2.5 text-sm leading-snug">
                <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-roble" />
                {aviso.texto}
              </p>
              <button type="button" onClick={onCerrar} aria-label="Cerrar aviso" className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center text-crema/70 hover:text-crema">
                <X size={16} aria-hidden />
              </button>
            </div>
            {aviso.codigo && (aviso.fecha || aviso.tipo === 'PEDIDO_NUEVO') && (
              <button
                type="button"
                onClick={() => {
                  abrir(aviso)
                  onCerrar()
                }}
                className="mt-3 min-h-9 bg-roble px-3 text-sm font-semibold text-tinta hover:bg-roble-2"
              >
                {aviso.tipo === 'PEDIDO_NUEVO' ? 'Ver los pedidos' : 'Ver la cita'}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
