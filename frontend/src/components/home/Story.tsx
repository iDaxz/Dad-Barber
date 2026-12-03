import { ArrowRight } from 'lucide-react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'

/*
 * La historia de Dad Barber, contada con el scroll y en vertical: la pantalla se queda fija y
 * las fotos y los textos suben como un carrete, atados al scroll (cada capítulo hace una pausa
 * para leerse). El nombre del capítulo va encima de su título.
 * El texto es el del dueño, repartido en capítulos.
 * Con "reducir movimiento" no hay pantalla fija: los capítulos se leen uno debajo del otro.
 */

type Capitulo = {
  marca: string
  titulo: string
  texto: string
  foto: string
  alt: string
  /** Encuadre de la foto (object-position). */
  encuadre?: string
  cierre?: boolean
}

const CAPITULOS: Capitulo[] = [
  {
    marca: 'La idea',
    titulo: 'Todo comenzó con una idea sencilla.',
    texto: 'Recuperar el verdadero significado de ser un caballero.',
    foto: '/img/ritual-brocha.webp',
    alt: 'Brocha de afeitar con mango de madera',
  },
  {
    marca: 'El oficio',
    titulo: 'Nació de la pasión por la barbería clásica.',
    texto: 'Y del respeto por un oficio que ha pasado de generación en generación.',
    foto: '/img/ritual-navaja.webp',
    alt: 'Barbero afeitando a un cliente con navaja entre el vapor',
    encuadre: '55% 50%',
  },
  {
    marca: 'Los de antes',
    titulo: 'Barberos que no solo cortaban cabello.',
    texto:
      'Aconsejaban, escuchaban y conocían a cada uno de sus clientes. Inspirados en ellos, creamos un espacio donde la tradición y el estilo moderno se encuentran.',
    foto: '/img/servicio-corte-barba.webp',
    alt: 'Barbero conversando con su cliente mientras le corta el cabello',
    encuadre: '50% 40%',
  },
  {
    marca: 'El nombre',
    titulo: 'Ser ese padre de la barbería.',
    texto:
      'El nombre representa nuestra filosofía: ser ese referente que entiende que un buen corte no se improvisa. Se perfecciona con experiencia, dedicación y carácter.',
    foto: '/img/historia-puerta.webp',
    alt: 'Puerta de la barbería',
    encuadre: '30% 50%',
  },
  {
    marca: 'Hoy',
    titulo: 'Más que un lugar para cortarse el cabello.',
    texto: 'Es un espacio para desconectar, renovar tu imagen y salir con la seguridad de quien sabe quién es.',
    foto: '/img/hero-video-poster.jpg',
    alt: 'Cliente con barba recién arreglada en la barbería',
    encuadre: '62% 40%',
    cierre: true,
  },
]

const TOTAL = CAPITULOS.length

/**
 * Del avance del scroll (0–1) al desplazamiento vertical del carrete: cada capítulo se queda
 * quieto un rato (para leerlo) y entre uno y otro el carrete sube.
 */
function useCarrete(progreso: MotionValue<number>) {
  const entrada: number[] = []
  const salida: string[] = []
  CAPITULOS.forEach((_, i) => {
    const y = `${(-i * 100) / TOTAL}%`
    entrada.push((i + 0.25) / TOTAL, (i + 0.75) / TOTAL)
    salida.push(y, y)
  })
  return useTransform(progreso, entrada, salida)
}

/** Versión sin pantalla fija (reducir movimiento). */
function HistoriaQuieta() {
  return (
    <section id="historia" className="bg-ebano py-24 sm:py-32" aria-labelledby="historia-title">
      <div className="mx-auto max-w-[90rem] px-4 sm:px-8 lg:px-12">
        <h2 id="historia-title" className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.02]">
          Nuestra historia
        </h2>
        <ol className="mt-14 grid gap-16 md:grid-cols-2">
          {CAPITULOS.map((c) => (
            <li key={c.marca} className="grid grid-cols-[7rem_1fr] items-start gap-5 sm:grid-cols-[9rem_1fr]">
              <img src={c.foto} alt={c.alt} loading="lazy" className="aspect-[4/5] w-full object-cover" style={{ objectPosition: c.encuadre }} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-laton">{c.marca}</p>
                <h3 className="mt-2 font-display text-2xl leading-tight">{c.titulo}</h3>
                <p className="mt-3 leading-relaxed text-crema/75">{c.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Story() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [activo, setActivo] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    setActivo(Math.min(TOTAL - 1, Math.floor(p * TOTAL)))
  })
  const carrete = useCarrete(scrollYProgress)

  if (reduce) return <HistoriaQuieta />

  return (
    <section
      ref={ref}
      id="historia"
      aria-labelledby="historia-title"
      className="relative bg-ebano"
      style={{ height: `${TOTAL * 95 + 10}svh` }}
    >
      <div className="sticky top-0 flex h-svh min-h-[36rem] flex-col overflow-hidden pb-24 pt-22 sm:pt-24 md:pb-10">
        {/* Luz cálida detrás de la foto */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_50%,rgba(201,165,123,0.14),transparent_58%)]"
        />

        <div className="relative mx-auto grid w-full max-w-[90rem] flex-1 grid-rows-[minmax(0,1fr)_auto] gap-6 px-4 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:grid-rows-1 md:items-center md:gap-14 lg:px-12">
          {/* Carrete de fotos: sube con el scroll */}
          <div className="relative h-full min-h-0 overflow-hidden md:order-2 md:mx-[6%] md:h-[min(78svh,44rem)]">
            <motion.ul style={{ y: carrete, height: `${TOTAL * 100}%` }} className="absolute inset-x-0 top-0">
              {CAPITULOS.map((c, i) => (
                <li key={c.foto} style={{ height: `${100 / TOTAL}%` }} className="relative">
                  <img
                    src={c.foto}
                    alt={c.alt}
                    loading={i === 0 ? undefined : 'lazy'}
                    style={{ objectPosition: c.encuadre }}
                    className="absolute inset-0 size-full object-cover"
                  />
                </li>
              ))}
            </motion.ul>
            {/* Viñeta para que la foto se funda con el fondo */}
            <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_30px_rgba(20,16,13,0.75)]" />
          </div>

          {/* Carrete de textos */}
          <div className="relative flex flex-col gap-4 md:order-1">
            <h2 id="historia-title" className="font-display text-lg text-crema/60 sm:text-xl">
              Nuestra historia
            </h2>

            {/* Los textos suben igual que las fotos; los bordes se desvanecen */}
            <div className="relative h-[18rem] overflow-hidden [mask-image:linear-gradient(180deg,transparent_0%,#000_5%,#000_95%,transparent_100%)] sm:h-[18.5rem] md:h-[25rem]">
              <motion.ol style={{ y: carrete, height: `${TOTAL * 100}%` }} className="absolute inset-x-0 top-0">
                {CAPITULOS.map((c, i) => (
                  <li
                    key={c.marca}
                    style={{ height: `${100 / TOTAL}%` }}
                    aria-hidden={i !== activo}
                    className={`flex flex-col justify-center transition-opacity duration-500 ${i === activo ? 'opacity-100' : 'opacity-30'}`}
                  >
                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-laton">{c.marca}</p>
                    <h3
                      className={`max-w-[16ch] font-display text-[clamp(2rem,4.4vw,3.75rem)] leading-[1.04] tracking-[-0.015em] ${
                        c.cierre ? 'italic text-roble-2' : ''
                      }`}
                    >
                      {c.titulo}
                    </h3>
                    <p className="mt-4 max-w-[44ch] leading-relaxed text-crema/75 sm:mt-5 sm:text-lg">{c.texto}</p>
                    {c.cierre && (
                      <Link
                        to="/reservar"
                        tabIndex={i === activo ? undefined : -1}
                        className="mt-5 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-crema underline decoration-roble decoration-2 underline-offset-[6px] hover:text-roble-2"
                      >
                        Reserva tu cita
                        <ArrowRight size={17} strokeWidth={1.75} aria-hidden />
                      </Link>
                    )}
                  </li>
                ))}
              </motion.ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
