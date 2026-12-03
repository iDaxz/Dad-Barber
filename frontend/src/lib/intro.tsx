import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Desde, Emblema, NombreMarca } from '../components/Logo'
import { IntroContext } from './intro-context'

/*
 * Intro de carga: fondo ébano, el logo al centro y una línea de latón que
 * avanza con la carga real (tipografías + foto del hero). Al terminar, el emblema
 * y el nombre vuelan a su lugar en el menú (layoutId compartido con el Nav).
 * Se ve una vez por sesión y nunca con "reducir movimiento".
 */

const KEY = 'db-intro-visto'
const MIN_MS = 2000
const MAX_MS = 4000
const EASE = [0.16, 1, 0.3, 1] as const


function alreadySeen() {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {
    /* sin almacenamiento: la intro simplemente se repite */
  }
}

/** Espera tipografías y la foto del hero, con un mínimo para que la intro se lea y un máximo por si la red es lenta. */
function useAssetsReady(onProgress: (p: number) => void) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    let loaded = 0
    const tasks = [
      document.fonts?.ready ?? Promise.resolve(),
      new Promise<void>((res) => {
        const img = new Image()
        img.onload = img.onerror = () => res()
        img.src = '/img/hero-video-poster.jpg' // póster del video del hero
      }),
      new Promise<void>((res) => setTimeout(res, MIN_MS)),
    ]
    tasks.forEach((t) =>
      t.then(() => {
        loaded += 1
        if (alive) onProgress(loaded / tasks.length)
      }),
    )
    const all = Promise.all(tasks)
    const cap = new Promise((res) => setTimeout(res, MAX_MS))
    Promise.race([all, cap]).then(() => {
      if (!alive) return
      onProgress(1)
      setReady(true)
    })
    return () => {
      alive = false
    }
  }, [onProgress])
  return ready
}

function Overlay({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0.08)
  const ready = useAssetsReady(setProgress)

  useEffect(() => {
    if (!ready) return
    // un respiro con la línea completa antes de volar
    const t = setTimeout(onDone, 380)
    return () => clearTimeout(t)
  }, [ready, onDone])

  return (
    <motion.div
      key="intro"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ebano"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
      aria-hidden
    >
      {/* hueco que ocupa el logo (el logo real va por encima, fuera del overlay) */}
      <Hueco />

      <motion.div
        className="mt-5 text-crema/60"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.7, ease: EASE }}
      >
        <Desde className={DESDE} />
      </motion.div>

      <div className="mt-8 h-px w-[min(18rem,60vw)] overflow-hidden bg-laton/15">
        <motion.div
          className="h-full origin-left bg-laton"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: progress }}
          transition={{ duration: 0.6, ease: EASE }}
        />
      </div>
    </motion.div>
  )
}

/* Medidas del logo en la intro (el hueco del overlay usa las mismas). */
const EMBLEMA = 'block h-[clamp(7rem,22vw,11rem)] w-auto'
const NOMBRE = 'block h-[clamp(1.5rem,5.2vw,2.6rem)] w-auto'
const DESDE = 'block h-[clamp(0.6rem,1.7vw,0.85rem)] w-auto'

function Hueco() {
  return (
    <div className="invisible flex flex-col items-center">
      <Emblema className={EMBLEMA} />
      <NombreMarca className={`mt-6 ${NOMBRE}`} />
    </div>
  )
}

/**
 * El logo grande de la intro: el emblema baja y el nombre sube desde una ranura.
 * Emblema y nombre comparten layoutId con los del menú y vuelan a su lugar al terminar.
 * Capas: barra móvil z-30 < overlay z-50 < menú z-60 < este logo z-71,
 * así el logo que vuela al menú nunca pasa por debajo del fondo negro.
 */
function IntroName() {
  const vuelo = { layout: { duration: 1, ease: [0.65, 0, 0.2, 1] as const } }
  return (
    <div className="pointer-events-none fixed inset-0 z-[71] flex flex-col items-center justify-center text-crema" aria-hidden>
      <motion.div layoutId="marca-emblema" transition={vuelo}>
        <motion.div
          initial={{ opacity: 0, y: -18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.1, ease: EASE }}
        >
          <Emblema className={EMBLEMA} />
        </motion.div>
      </motion.div>
      <motion.div layoutId="marca-nombre" transition={vuelo} className="mt-6 overflow-hidden">
        <motion.div initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }}>
          <NombreMarca className={NOMBRE} />
        </motion.div>
      </motion.div>
      {/* copias invisibles de lo que sigue en el overlay: así el logo cae exacto en su hueco */}
      <Desde className={`invisible mt-5 ${DESDE}`} />
      <div className="invisible mt-8 h-px" />
    </div>
  )
}

export function IntroProvider({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  const [done, setDone] = useState(() => reduce || alreadySeen())

  useEffect(() => {
    if (done) return
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prev
    }
  }, [done])

  const finish = useCallback(() => {
    markSeen()
    setDone(true)
  }, [])

  return (
    <IntroContext.Provider value={{ done }}>
      {children}
      <AnimatePresence>{!done && <Overlay onDone={finish} />}</AnimatePresence>
      {!done && <IntroName />}
    </IntroContext.Provider>
  )
}
