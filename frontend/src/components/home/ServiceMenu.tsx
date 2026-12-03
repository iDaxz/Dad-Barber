import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from 'motion/react'
import { useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { BarberPole } from '../ui/BarberPole'
import { Reveal } from '../ui/Reveal'
import { SERVICES, soles, type Service } from '../../data/shop'

/*
 * Carta de servicios al estilo de una carta impresa de barbería:
 * título con adornos, dos columnas con línea de puntos hasta el precio
 * y el poste de barbero al centro. Con el mouse, al pasar por un servicio aparece
 * una foto breve del corte que sigue al cursor (en táctil no se muestra).
 */

function Flourish({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 120 24"
      className={`h-4 w-12 shrink-0 text-nogal sm:h-6 sm:w-28 ${flip ? '-scale-x-100' : ''}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M118 12H46c-10 0-14-8-22-8-7 0-10 5-10 8s3 7 8 7c4 0 6-3 6-5.5S26 9 23 9" />
      <path d="M46 12c-6 0-9 5-15 5" strokeWidth="1.2" />
      <path d="M4 12h6" />
    </svg>
  )
}


function ServiceItem({ s, onVer }: { s: Service; onVer: (s: Service, e: PointerEvent) => void }) {
  return (
    <li onPointerEnter={(e) => onVer(s, e)}>
      <Link
        to={`/reservar?servicio=${s.id}`}
        className="group block py-4 outline-offset-4 transition-colors sm:py-5"
      >
        <span className="flex items-baseline gap-3">
          <span className="font-display text-[1.35rem] font-semibold leading-tight text-tinta transition-colors group-hover:text-nogal sm:text-2xl">
            {s.name}
          </span>
          <span
            aria-hidden
            className="min-w-6 flex-1 translate-y-[-0.25em] border-b-2 border-dotted border-roble/80"
          />
          <span className="tabular whitespace-nowrap font-mono text-lg font-medium text-nogal" data-assumed>
            {s.addOn && <span className="mr-1 text-sm">+</span>}
            {soles(s.price)}
          </span>
        </span>
        <span className="mt-1.5 flex flex-wrap items-baseline gap-x-3 text-[0.95rem] leading-snug text-tinta/70">
          <span className="tabular font-mono text-xs uppercase tracking-[0.12em] text-nogal/80">{s.minutes} min</span>
          <span>{s.detail}</span>
        </span>
      </Link>
    </li>
  )
}

/** Foto que sigue al cursor, con un leve giro según hacia dónde se mueve. */
function useVistazo() {
  const reduce = useReducedMotion()
  const [activo, setActivo] = useState<Service | null>(null)
  // La foto se abre hacia el centro (donde está el poste): a la derecha en la columna izquierda y al revés
  const [lado, setLado] = useState<'izq' | 'der'>('izq')
  const precargado = useRef(false)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const resorte = { stiffness: 320, damping: 30, mass: 0.6 }
  const sx = useSpring(mx, resorte)
  const sy = useSpring(my, resorte)
  const giro = useTransform(useVelocity(sx), [-1600, 0, 1600], [-7, 0, 7], { clamp: true })

  const mover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    mx.set(e.clientX)
    my.set(e.clientY)
  }
  const ver = (s: Service, e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    if (!precargado.current) {
      precargado.current = true
      SERVICES.forEach((x) => x.photo && (new Image().src = x.photo))
    }
    // Al entrar, la foto aparece donde está el cursor (sin viajar desde la última posición)
    if (!activo) {
      sx.jump(e.clientX)
      sy.jump(e.clientY)
    }
    mover(e)
    setActivo(s.photo ? s : null)
  }

  // En el body: así ningún contenedor con transform o overflow lo recorta
  const foto = createPortal(
    <motion.div
      aria-hidden
      style={{ x: reduce ? mx : sx, y: reduce ? my : sy, rotate: reduce ? 0 : giro }}
      className="pointer-events-none fixed left-0 top-0 z-40 hidden lg:block"
    >
      <AnimatePresence>
        {activo && (
          <motion.div
            key="marco"
            initial={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduce ? 1 : 0.9, transition: { duration: 0.18 } }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className={`relative -translate-y-1/2 overflow-hidden ${lado === 'izq' ? 'translate-x-8' : '-translate-x-[calc(100%+2rem)]'} bg-tinta shadow-[0_24px_50px_-18px_rgba(30,26,22,0.6)]`}
          >
            <div className="relative aspect-[4/5] w-52 xl:w-60">
              <AnimatePresence initial={false}>
                <motion.img
                  key={activo.id}
                  src={activo.photo}
                  alt=""
                  initial={{ opacity: 0, scale: reduce ? 1 : 1.12 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 size-full object-cover"
                />
              </AnimatePresence>
            </div>
            <p className="tabular bg-crema px-3 py-2 font-mono text-xs text-tinta">
              {activo.minutes} min · {soles(activo.price)}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body,
  )

  const lista = (l: 'izq' | 'der') => ({
    onPointerEnter: () => setLado(l),
    onPointerMove: mover,
    onPointerLeave: () => setActivo(null),
  })

  return { foto, ver, lista }
}

export function ServiceMenu() {
  const half = Math.ceil(SERVICES.length / 2)
  const left = SERVICES.slice(0, half)
  const right = SERVICES.slice(half)
  const vistazo = useVistazo()

  return (
    <section
      id="servicios"
      className="relative overflow-hidden bg-crema py-24 text-tinta sm:py-32"
      aria-labelledby="servicios-title"
    >
      {/* Papel: luz suave al centro y bordes algo más oscuros */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(255,255,255,0.45),transparent_60%),radial-gradient(ellipse_at_50%_50%,transparent_55%,rgba(90,58,36,0.12)_100%)]"
      />

      <div className="relative mx-auto max-w-[78rem] px-4 sm:px-8 lg:px-12">
        <Reveal as="header" className="flex flex-col items-center text-center">
          <div className="flex items-center gap-3 sm:gap-6">
            <Flourish />
            <h2
              id="servicios-title"
              className="font-display text-[clamp(2.1rem,4.6vw,3.75rem)] font-semibold uppercase leading-none tracking-[0.04em]"
            >
              Servicios
            </h2>
            <Flourish flip />
          </div>
          <ul className="mt-5 flex gap-4" aria-hidden>
            {Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="size-1.5 rotate-45 bg-laton" />
            ))}
          </ul>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-tinta/75">
            Cada precio y cada duración son los que reservas en la agenda. Pagas en el local.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-x-12 lg:mt-16 lg:grid-cols-[1fr_auto_1fr] lg:items-start xl:gap-x-16">
          <Reveal delay={0.05}>
            <ul className="divide-y divide-tinta/10" {...vistazo.lista('izq')}>
              {left.map((s) => (
                <ServiceItem key={s.id} s={s} onVer={vistazo.ver} />
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.15} y={40} className="hidden h-[26rem] justify-center self-center lg:flex">
            <BarberPole />
          </Reveal>

          <Reveal delay={0.25}>
            <ul
              className="divide-y divide-tinta/10 border-t border-tinta/10 lg:border-t-0"
              {...vistazo.lista('der')}
            >
              {right.map((s) => (
                <ServiceItem key={s.id} s={s} onVer={vistazo.ver} />
              ))}
            </ul>
          </Reveal>
        </div>

        {vistazo.foto}

        <div className="mt-14 flex flex-col items-center gap-5">
          <Link
            to="/reservar"
            className="inline-flex min-h-12 items-center border-2 border-tinta px-8 font-semibold tracking-[0.02em] transition-colors hover:bg-tinta hover:text-crema active:translate-y-px"
          >
            Reservar cita
          </Link>
          <Link to="/servicios" className="inline-flex min-h-11 items-center text-[0.95rem] text-nogal underline hover:text-tinta">
            Ver los servicios en detalle
          </Link>
        </div>
      </div>
    </section>
  )
}
