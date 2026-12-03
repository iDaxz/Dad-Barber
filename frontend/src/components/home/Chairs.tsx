import { Scissors } from 'lucide-react'
import { Photo } from '../ui/Photo'
import { motion, useReducedMotion } from 'motion/react'
import { BARBERS, type Barber } from '../../data/shop'

const EASE = [0.16, 1, 0.3, 1] as const

/*
 * Los barberos, como un árbol de oficio: el maestro arriba y en grande, sobre
 * "DAD" en sombra; los tres que aprendieron con él, abajo, en marcos de latón.
 * Los retratos tienen fondo casi negro y se mezclan con la sección (lighten),
 * así no se ve el borde de la foto.
 */

function Ornament() {
  return (
    <div className="flex items-center justify-center gap-4 text-laton" aria-hidden>
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-laton/70 sm:w-28" />
      <span className="size-1 rotate-45 bg-laton" />
      <span className="grid size-10 rotate-45 place-items-center border border-laton/60">
        <Scissors size={16} strokeWidth={1.5} className="-rotate-45" />
      </span>
      <span className="size-1 rotate-45 bg-laton" />
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-laton/70 sm:w-28" />
    </div>
  )
}

/**
 * Especialidad: va debajo del nombre y el cargo, en el hueco que ya reserva el marco,
 * así nunca pisa otro texto. Aparece al pasar el cursor o al enfocar con teclado;
 * en pantallas táctiles (sin hover) se ve siempre.
 */
function Detail({ b }: { b: Barber }) {
  return (
    <p className="mx-auto mt-3 min-h-[2.75rem] max-w-[26ch] translate-y-1.5 text-[0.9rem] leading-snug text-crema/75 opacity-0 transition-[opacity,transform] duration-500 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
      {b.specialty}.
    </p>
  )
}

function Apprentice({ b, i }: { b: Barber; i: number }) {
  const reduce = useReducedMotion()
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease: EASE }}
      className={`group relative mx-auto w-full max-w-[19rem] pt-4 ${i === 1 ? 'md:mt-10' : ''}`}
      tabIndex={0}
      aria-label={`${b.name}, ${b.role.toLowerCase()}. ${b.specialty}.`}
    >
      {/* Marco de latón alrededor de toda la tarjeta; al pasar el cursor se abre un poco hacia afuera */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 border border-laton/45 transition-[top,right,bottom,left,border-color] duration-500 ease-out-expo group-hover:-inset-2.5 group-hover:border-laton/75 group-focus-visible:-inset-2.5 group-focus-visible:border-laton/75"
      >
        <span className="absolute -left-2 -top-2 size-3 border-l border-t border-laton" />
        <span className="absolute -right-2 -top-2 size-3 border-r border-t border-laton" />
        <span className="absolute -bottom-2 -left-2 size-3 border-b border-l border-laton" />
        <span className="absolute -bottom-2 -right-2 size-3 border-b border-r border-laton" />
        <span className="absolute -left-[3px] top-1/2 size-1.5 -translate-y-1/2 rotate-45 bg-laton" />
        <span className="absolute -right-[3px] top-1/2 size-1.5 -translate-y-1/2 rotate-45 bg-laton" />
      </div>

      <div className="relative mx-4 overflow-hidden">
        <Photo
          surface="bg-transparent"
          frameClassName="aspect-[4/5] w-full"
          src={b.photo}
          alt={b.photoAlt}
          className="size-full object-cover mix-blend-lighten [mask-composite:intersect] [mask-image:linear-gradient(180deg,transparent_0%,#000_10%,#000_58%,transparent_96%),linear-gradient(90deg,transparent_0%,#000_22%,#000_78%,transparent_100%)] group-hover:scale-[1.03]"
        />
      </div>

      <div className="relative -mt-8 pb-5 text-center">
        <h3 className="font-display text-[1.45rem] font-semibold uppercase leading-none tracking-[0.06em]">{b.name}</h3>
        <p className="mt-2 text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-laton">{b.role}</p>
        <Detail b={b} />
      </div>
    </motion.li>
  )
}

export function Chairs() {
  const reduce = useReducedMotion()
  const [master, ...apprentices] = BARBERS

  return (
    <section
      id="barberos"
      className="relative isolate overflow-hidden bg-ebano pb-24 pt-16 sm:pb-32 sm:pt-24"
      aria-labelledby="barberos-title"
    >
      <h2 id="barberos-title" className="sr-only">
        Los barberos
      </h2>
      <Ornament />

      {/* El maestro */}
      <div className="relative mx-auto mt-10 max-w-[90rem] px-4 sm:px-8 lg:px-12">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[6%] -z-10 select-none text-center font-deco text-[clamp(7.5rem,34vw,30rem)] font-bold uppercase leading-[0.8] text-nogal/45"
        >
          Dad
        </span>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '0px 0px -10% 0px' }}
          transition={{ duration: 1.1, ease: EASE }}
          className="group relative mx-auto w-full max-w-[22rem] sm:max-w-[26rem]"
          tabIndex={0}
          aria-label={`${master.name}, ${master.role.toLowerCase()}. ${master.specialty}.`}
        >
          <div className="relative">
            <Photo
              surface="bg-transparent"
              frameClassName="aspect-[4/5] w-full"
              src={master.photo}
              alt={master.photoAlt}
              className="size-full object-cover mix-blend-lighten [mask-composite:intersect] [mask-image:linear-gradient(180deg,#000_60%,transparent_97%),linear-gradient(90deg,transparent_0%,#000_15%,#000_85%,transparent_100%)]"
            />
          </div>
          <div className="relative -mt-6 text-center">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-roble">El maestro</p>
            <h3 className="mt-2 font-display text-[clamp(1.9rem,3vw,2.5rem)] font-semibold uppercase leading-none tracking-[0.06em]">
              {master.name}
            </h3>
            <p className="mt-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-laton">{master.role}</p>
            <Detail b={master} />
          </div>
        </motion.div>
      </div>

      {/* Hilo que baja del maestro a los tres */}
      <div aria-hidden className="mx-auto mt-12 flex max-w-[60rem] flex-col items-center px-4 sm:px-8">
        <span className="h-12 w-px bg-gradient-to-b from-transparent to-laton/60" />
        <span className="hidden h-px w-[66%] bg-laton/40 md:block" />
      </div>

      {/* Los que aprendieron con él */}
      <ol className="mx-auto mt-10 grid max-w-[64rem] gap-14 px-4 sm:px-8 md:mt-4 md:grid-cols-3 md:gap-8 md:pt-6 lg:px-12">
        {apprentices.map((b, i) => (
          <Apprentice key={b.id} b={b} i={i} />
        ))}
      </ol>
    </section>
  )
}
