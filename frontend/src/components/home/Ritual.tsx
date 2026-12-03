import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'

/*
 * El afeitado con navaja, en horizontal y paso por paso: al bajar, la sección se queda fija y
 * se ve un solo paso a la vez, a todo el ancho. Cada paso se detiene para leerse y luego la
 * tira se desliza a la izquierda hasta el siguiente, atada al scroll (si subes, vuelve).
 * Con "reducir movimiento" no hay pantalla fija: los pasos se recorren con el dedo.
 */

const PASOS = [
  {
    title: 'Toalla caliente',
    text: 'Dos minutos de toalla caliente ablandan la barba y abren el poro. Sin este paso, la navaja tira.',
    photo: '/img/ritual-toalla.webp',
    alt: 'Barbero presionando una toalla caliente sobre el rostro del cliente',
    encuadre: '50% 60%',
  },
  {
    title: 'Espuma a brocha',
    text: 'Jabón batido en el tazón y aplicado con brocha, en círculos, para levantar cada pelo.',
    photo: '/img/ritual-brocha.webp',
    alt: 'Brocha de afeitar con mango de madera',
    encuadre: '50% 50%',
  },
  {
    title: 'Dos pasadas de navaja',
    text: 'La primera a favor del pelo, la segunda en contra. Así la enseñó Ernesto a los otros tres.',
    photo: '/img/ritual-navaja.webp',
    alt: 'Barbero afeitando con navaja entre el vapor de la toalla',
    encuadre: '55% 50%',
  },
  {
    title: 'Toalla fría y bálsamo',
    text: 'La toalla fría cierra el poro y el bálsamo sin alcohol calma la piel. Sales sin ardor.',
    photo: '/img/ritual-balsamo.webp',
    alt: 'Cliente recostado con una toalla sobre los ojos mientras el barbero termina',
    encuadre: '50% 50%',
  },
]

const TITULO = 'El afeitado con navaja, paso a paso'
const TOTAL = PASOS.length

/** Una diapositiva por paso, del ancho de la pantalla: foto a un lado, texto al otro. */
function Diapositivas() {
  return (
    <>
      {PASOS.map((p, i) => (
        <li key={p.title} className="w-screen shrink-0">
          <div className="mx-auto grid h-full max-w-[90rem] items-center gap-6 px-4 sm:px-8 md:grid-cols-2 md:gap-16 lg:px-12">
            <div className="relative h-[34svh] overflow-hidden bg-humo md:h-[min(60svh,38rem)]">
              <img
                src={p.photo}
                alt={p.alt}
                loading="lazy"
                style={{ objectPosition: p.encuadre }}
                className="size-full object-cover"
              />
            </div>
            <div>
              <p className="tabular font-mono text-sm text-roble" aria-hidden>
                {String(i + 1).padStart(2, '0')} / {String(PASOS.length).padStart(2, '0')}
              </p>
              <h3 className="mt-3 font-display text-[clamp(2rem,4vw,3.75rem)] leading-[1.02] tracking-[-0.015em]">{p.title}</h3>
              <p className="mt-4 max-w-[40ch] leading-relaxed text-crema/75 sm:text-lg md:mt-6">{p.text}</p>
            </div>
          </div>
        </li>
      ))}
    </>
  )
}

export function Ritual() {
  const reduce = useReducedMotion()
  const seccion = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: seccion, offset: ['start start', 'end end'] })

  // Cada paso se queda quieto un tramo (para leerlo) y entre uno y otro la tira se desliza
  const entrada: number[] = []
  const salida: string[] = []
  for (let i = 0; i < TOTAL; i++) {
    const x = `${(-i * 100) / TOTAL}%`
    entrada.push(i / TOTAL + 0.05 / TOTAL, (i + 0.6) / TOTAL)
    salida.push(x, x)
  }
  const x = useTransform(scrollYProgress, entrada, salida)

  if (reduce) {
    return (
      <section id="ritual" className="bg-ebano py-24 sm:py-32" aria-labelledby="ritual-title">
        <h2
          id="ritual-title"
          className="mx-auto max-w-[90rem] px-4 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.02] tracking-[-0.015em] sm:px-8 lg:px-12"
        >
          {TITULO}
        </h2>
        <ol className="mt-12 flex snap-x snap-mandatory overflow-x-auto pb-4 [&>li]:snap-start">
          <Diapositivas />
        </ol>
      </section>
    )
  }

  return (
    <section
      ref={seccion}
      id="ritual"
      aria-labelledby="ritual-title"
      className="relative bg-ebano"
      // Una pantalla de scroll por paso
      style={{ height: `${TOTAL * 100}svh` }}
    >
      <div className="sticky top-0 flex h-svh min-h-[36rem] flex-col overflow-hidden pb-20 pt-24 md:pb-10 md:pt-28">
        <h2
          id="ritual-title"
          className="mx-auto w-full max-w-[90rem] px-4 font-display text-[clamp(1.75rem,4.5vw,3.75rem)] leading-[1.02] tracking-[-0.015em] sm:px-8 lg:px-12"
        >
          {TITULO}
        </h2>

        <div className="relative mt-6 min-h-0 flex-1 md:mt-8">
          <motion.ol style={{ x, width: `${TOTAL * 100}vw` }} className="absolute inset-y-0 left-0 flex">
            <Diapositivas />
          </motion.ol>
        </div>
      </div>
    </section>
  )
}
