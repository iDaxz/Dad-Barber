import { X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'

const EASE = [0.16, 1, 0.3, 1] as const
const ENFOCABLES = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/** En escritorio la ventana aparece al centro; en celular sube desde abajo. */
export function useEscritorio() {
  const consulta = '(min-width: 768px)'
  const [es, setEs] = useState(() => typeof window !== 'undefined' && window.matchMedia(consulta).matches)
  useEffect(() => {
    const m = window.matchMedia(consulta)
    const cambio = () => setEs(m.matches)
    m.addEventListener('change', cambio)
    return () => m.removeEventListener('change', cambio)
  }, [])
  return es
}

/**
 * Ventana emergente del panel con título, contenido que se desplaza y pie fijo.
 * Se cierra con Esc, con la X o tocando fuera (onCerrar decide si de verdad cierra).
 * Mientras está abierta la página de atrás no se mueve y el foco no sale de la ventana.
 */
export function Hoja({
  abierta,
  titulo,
  subtitulo,
  onCerrar,
  pie,
  children,
}: {
  abierta: boolean
  titulo: string
  subtitulo?: ReactNode
  onCerrar: () => void
  pie?: ReactNode
  children: ReactNode
}) {
  const reduce = useReducedMotion()
  const escritorio = useEscritorio()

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

  const fuera = reduce ? { opacity: 0 } : escritorio ? { opacity: 0, scale: 0.96, y: 12 } : { y: '100%' }
  const dentro = reduce ? { opacity: 1 } : escritorio ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }

  return (
    <AnimatePresence>
      {abierta && (
        <div key="hoja" className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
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
            aria-labelledby="hoja-titulo"
            initial={fuera}
            animate={dentro}
            exit={{ ...fuera, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            transition={{ duration: escritorio ? 0.35 : 0.45, ease: EASE }}
            className="relative flex max-h-[94dvh] w-full flex-col bg-crema text-tinta shadow-[0_30px_80px_rgba(20,16,13,0.35)] md:max-h-[min(90dvh,52rem)] md:max-w-[44rem]"
          >
            <Marco titulo={titulo} subtitulo={subtitulo} onCerrar={onCerrar} pie={pie}>
              {children}
            </Marco>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

function Marco({
  titulo,
  subtitulo,
  onCerrar,
  pie,
  children,
}: {
  titulo: string
  subtitulo?: ReactNode
  onCerrar: () => void
  pie?: ReactNode
  children: ReactNode
}) {
  const caja = useRef<HTMLDivElement>(null)
  // onCerrar puede cambiar en cada render (depende del formulario): se lee siempre el último
  const cerrarRef = useRef(onCerrar)
  useEffect(() => {
    cerrarRef.current = onCerrar
  })

  useEffect(() => {
    // El foco entra al primer campo (en celular no, para que no salte el teclado de golpe)
    const primero = caja.current?.querySelector<HTMLElement>('input:not([disabled]),textarea:not([disabled])')
    if (primero && window.matchMedia('(min-width: 768px)').matches) primero.focus()
    else caja.current?.querySelector<HTMLElement>('[data-cerrar]')?.focus()
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && cerrarRef.current()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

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
      <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 bg-tinta/15 md:hidden" />
      <header className="flex items-start justify-between gap-4 border-b border-tinta/10 px-6 pb-4 pt-3 md:px-8 md:pt-6">
        <div className="min-w-0">
          <h2 id="hoja-titulo" className="font-display text-[1.9rem] leading-tight">
            {titulo}
          </h2>
          {subtitulo && <div className="mt-1 text-sm text-tinta/60">{subtitulo}</div>}
        </div>
        <button
          data-cerrar
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar"
          className="-mr-2 grid size-10 shrink-0 place-items-center text-tinta/70 transition-colors hover:bg-tinta/5 hover:text-tinta"
        >
          <X size={20} aria-hidden />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6 md:px-8">{children}</div>
      {pie && (
        <footer className="shrink-0 border-t border-tinta/10 bg-tinta/[0.03] px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8">
          {pie}
        </footer>
      )}
    </div>
  )
}
