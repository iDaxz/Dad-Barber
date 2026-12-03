import { ArrowRight } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink } from 'react-router-dom'
import { HOURS, SHOP } from '../data/shop'
import { BarberPole } from './ui/BarberPole'

/*
 * Menú del celular: panel a pantalla completa bajo la cabecera, con el poste de barbero
 * girando al costado (el mismo de la carta del inicio). Va en el body con un portal: dentro
 * de la cabecera (que tiene backdrop-blur) un "fixed" se mide contra la cabecera y no
 * contra la pantalla, por eso antes se veía transparente.
 */

const EASE = [0.16, 1, 0.3, 1] as const

const ENLACES = [
  { to: '/', label: 'Inicio', nota: 'La barbería de Barranco' },
  { to: '/servicios', label: 'Servicios', nota: 'Corte, barba y afeitado' },
  { to: '/productos', label: 'Productos', nota: 'Para cabello y barba' },
  { to: '/barberos', label: 'Barberos', nota: 'Ernesto y los que formó' },
]

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/** "Abierto ahora · hasta las 21:00" con la hora de Lima. */
function estadoLocal(): { abierto: boolean; texto: string } {
  const ahora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Lima' }))
  const min = ahora.getHours() * 60 + ahora.getMinutes()
  const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3))
  const hoy = HOURS[ahora.getDay()]
  if (hoy && min >= aMin(hoy.open) && min < aMin(hoy.close)) return { abierto: true, texto: `Abierto ahora · hasta las ${hoy.close}` }
  if (hoy && min < aMin(hoy.open)) return { abierto: false, texto: `Hoy abrimos a las ${hoy.open}` }
  for (let i = 1; i <= 7; i++) {
    const d = (ahora.getDay() + i) % 7
    const h = HOURS[d]
    if (h) return { abierto: false, texto: `Cerrado · abrimos ${i === 1 ? 'mañana' : `el ${DIAS[d]}`} a las ${h.open}` }
  }
  return { abierto: false, texto: 'Cerrado' }
}

export function MenuMovil({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion()
  const primero = useRef<HTMLAnchorElement>(null)
  const estado = estadoLocal()

  // Al abrir, el foco va al primer enlace
  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => primero.current?.focus({ preventScroll: true }), 250)
    return () => window.clearTimeout(t)
  }, [open])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          id="menu-movil"
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          initial={reduce ? { opacity: 0 } : { clipPath: 'inset(0 0 100% 0)' }}
          animate={reduce ? { opacity: 1 } : { clipPath: 'inset(0 0 0% 0)' }}
          exit={reduce ? { opacity: 0 } : { clipPath: 'inset(0 0 100% 0)', transition: { duration: 0.4, ease: [0.7, 0, 0.84, 0] } }}
          transition={{ duration: 0.6, ease: EASE }}
          className="fixed inset-0 z-[55] flex flex-col overflow-hidden bg-ebano pt-18 text-crema md:hidden"
        >
          {/* Luz cálida detrás del poste */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_100%_45%,rgba(201,165,123,0.16),transparent_55%)]"
          />

          {/* Poste: entra desde la derecha y queda entero, separado del borde */}
          <motion.div
            aria-hidden
            initial={reduce ? false : { x: 80, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reduce ? undefined : { x: 60, opacity: 0, transition: { duration: 0.25 } }}
            transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
            className="pointer-events-none absolute right-4 top-[calc(4.5rem+4vh)] h-[min(52svh,23rem)] sm:right-10"
          >
            <BarberPole />
          </motion.div>

          <nav aria-label="Menú del celular" className="relative flex-1 overflow-y-auto px-5 pt-6 sm:px-8">
            <ul className="max-w-[min(17rem,calc(100%-8rem))] border-t border-laton/25">
              {ENLACES.map((l, i) => (
                <li key={l.to} className="overflow-hidden border-b border-laton/25">
                  <motion.div
                    initial={reduce ? false : { y: '105%' }}
                    animate={{ y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.7, delay: 0.12 + i * 0.06, ease: EASE }}
                  >
                    <NavLink
                      ref={i === 0 ? primero : undefined}
                      to={l.to}
                      end={l.to === '/'}
                      onClick={onClose}
                      className="group block py-4"
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex items-center gap-3">
                            <span
                              aria-hidden
                              className={`size-1.5 rotate-45 transition-colors ${isActive ? 'bg-laton' : 'bg-transparent'}`}
                            />
                            <span
                              className={`font-display text-[2.35rem] leading-none transition-colors ${
                                isActive ? 'italic text-roble-2' : 'text-crema group-active:text-roble-2'
                              }`}
                            >
                              {l.label}
                            </span>
                          </span>
                          <span className="mt-1.5 block pl-[1.125rem] text-sm text-crema/50">{l.nota}</span>
                        </>
                      )}
                    </NavLink>
                  </motion.div>
                </li>
              ))}
            </ul>
          </nav>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.6, delay: 0.4, ease: EASE }}
            className="relative border-t border-laton/25 bg-humo/60 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 sm:px-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
              <p className="flex items-center gap-2 text-crema/80">
                <span aria-hidden className={`size-1.5 rounded-full ${estado.abierto ? 'bg-roble' : 'bg-crema/30'}`} />
                {estado.texto}
              </p>
              <a href={SHOP.mapUrl} target="_blank" rel="noreferrer" className="text-crema/55 underline underline-offset-4">
                {SHOP.district}
              </a>
            </div>
            <Link
              to="/reservar"
              onClick={onClose}
              className="mt-5 flex min-h-13 items-center justify-center gap-2 bg-roble text-lg font-semibold text-tinta active:bg-roble-2"
            >
              Reservar cita
              <ArrowRight size={18} strokeWidth={1.75} aria-hidden />
            </Link>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
