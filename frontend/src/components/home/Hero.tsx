import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useIntro } from '../../lib/intro-context'

const EASE = [0.16, 1, 0.3, 1] as const

/*
 * Hero con video de fondo (Mixkit, licencia libre: "Barber cutting the hair of a bearded man").
 * Sin botones ni horario: titular y una línea, en un bloque compacto a la izquierda.
 * El video no se carga si el usuario pide menos movimiento o ahorro de datos: queda el póster.
 */

const VIDEO = '/video/hero-corte-barba.mp4'
const POSTER = '/img/hero-video-poster.jpg'

const LINEAS = [
  { palabras: ['La', 'esencia', 'de', 'siempre,'], cursiva: false },
  { palabras: ['una', 'nueva', 'versión', 'de', 'ti.'], cursiva: true },
]

/** Cada palabra sube desde detrás de una máscara, una tras otra. */
function Titular({ listo }: { listo: boolean }) {
  const reduce = useReducedMotion()
  return (
    <h1 className="font-display text-[clamp(3rem,13vw,5.5rem)] md:text-[clamp(3rem,6.2vw,7.25rem)] font-extrabold leading-[0.92] tracking-[-0.035em] [text-wrap:balance]">
      {LINEAS.map((l, li) => (
        <span key={l.palabras[0]} className={`block ${l.cursiva ? 'font-bold italic text-roble-2' : 'text-crema'}`}>
          {l.palabras.map((p, pi) => {
            // Orden de la palabra en todo el titular, para escalonar la entrada
            const i = (li === 0 ? 0 : LINEAS[0].palabras.length) + pi
            return (
              <span key={p + i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <motion.span
                  className="inline-block"
                  initial={reduce ? false : { y: '105%' }}
                  animate={listo ? { y: 0 } : { y: '105%' }}
                  transition={{ duration: 1, delay: 0.25 + i * 0.07, ease: EASE }}
                >
                  {p}
                </motion.span>
                {' '}
              </span>
            )
          })}
        </span>
      ))}
    </h1>
  )
}

export function Hero() {
  const reduce = useReducedMotion()
  const { done } = useIntro()
  const video = useRef<HTMLVideoElement>(null)
  // Con ahorro de datos o menos movimiento, solo el póster
  const [conVideo] = useState(() => {
    const ahorro = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    return !ahorro && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [visible, setVisible] = useState(false)

  // El video aparece con un fundido cuando ya tiene cuadros para mostrar
  useEffect(() => {
    const v = video.current
    if (!v) return
    const listo = () => setVisible(true)
    if (v.readyState >= 3) listo()
    v.addEventListener('canplay', listo)
    return () => v.removeEventListener('canplay', listo)
  }, [])

  // Fuera de la pantalla, el video se detiene (ahorra batería); al volver, sigue
  useEffect(() => {
    const v = video.current
    if (!v) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause()
      else void v.play().catch(() => {})
    })
    io.observe(v)
    return () => io.disconnect()
  }, [])

  return (
    <section id="inicio" aria-label="Inicio" className="relative isolate flex min-h-[36rem] h-[100svh] overflow-hidden bg-ebano text-crema">
      {/* Fondo: póster mientras carga, luego el video */}
      <img src={POSTER} alt="" aria-hidden className="absolute inset-0 -z-20 size-full object-cover object-[62%_40%]" fetchPriority="high" />
      {conVideo && (
        <video
          ref={video}
          className={`absolute inset-0 -z-20 size-full object-cover object-[62%_40%] transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0'}`}
          src={VIDEO}
          poster={POSTER}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
          tabIndex={-1}
        />
      )}

      {/* Velo: oscuro abajo a la izquierda (donde va el texto) y una viñeta suave en los bordes */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(20,16,13,0.92)_0%,rgba(20,16,13,0.55)_38%,rgba(20,16,13,0.15)_70%,rgba(20,16,13,0.45)_100%),linear-gradient(90deg,rgba(20,16,13,0.6)_0%,transparent_60%)]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 shadow-[inset_0_0_180px_40px_rgba(20,16,13,0.55)]" />

      <div className="mx-auto flex w-full max-w-[90rem] flex-col items-start justify-end px-4 pb-14 pt-28 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
        {/* Bloque compacto a la izquierda: el video respira a la derecha */}
        <div className="w-full max-w-[66rem] text-left">
          <Titular listo={done} />

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={done ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 1, delay: 1.05, ease: EASE }}
            className="mt-6 max-w-[34ch] text-[1.05rem] leading-relaxed text-crema/85 sm:mt-8 sm:text-lg"
          >
            Date un rato para ti. Sales viéndote bien y sintiéndote todavía mejor.
          </motion.p>
        </div>
      </div>
    </section>
  )
}
