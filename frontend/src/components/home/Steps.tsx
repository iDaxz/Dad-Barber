import { Check, Clock, MessageCircle } from 'lucide-react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BARBERS } from '../../data/shop'

const STEPS = [
  { title: 'Elige el servicio', text: 'Ves la duración y el precio antes de seguir.' },
  { title: 'Elige a tu barbero', text: 'O marca “el primero libre” y te asignamos al que esté disponible.' },
  { title: 'Toca una hora libre', text: 'Te la guardamos 5 minutos mientras completas tus datos.' },
  { title: 'Recibe tu código', text: 'Lo muestras al llegar. Pagas en el local con efectivo, tarjeta, Yape o Plin.' },
]
const STEP_MS = 4200

/* ---------- Pantallas de ejemplo de la reserva (datos de demostración) ---------- */

function ScreenService() {
  const rows = [
    ['Corte clásico', '30 min', 'S/ 35'],
    ['Degradado', '45 min', 'S/ 40'],
    ['Corte y barba', '60 min', 'S/ 58'],
    ['Afeitado con navaja', '45 min', 'S/ 39'],
  ]
  return (
    <div className="flex h-full flex-col">
      <p className="font-display text-2xl">¿Qué te hacemos?</p>
      <ul className="mt-5 space-y-2.5">
        {rows.map(([n, m, p], i) => (
          <li
            key={n}
            className={`flex items-center justify-between border px-3.5 py-3 ${i === 2 ? 'border-roble bg-roble/15' : 'border-crema/15'}`}
          >
            <span>
              <span className="block text-[0.95rem] font-semibold">{n}</span>
              <span className="text-xs text-piedra">{m}</span>
            </span>
            <span className="flex items-center gap-2 font-mono text-sm text-roble-2">
              {p}
              {i === 2 && <Check size={16} className="text-roble" aria-hidden />}
            </span>
          </li>
        ))}
      </ul>
      <span className="mt-auto flex min-h-11 items-center justify-center bg-roble text-sm font-semibold text-tinta">Continuar</span>
    </div>
  )
}

function ScreenBarber() {
  return (
    <div className="flex h-full flex-col">
      <p className="font-display text-2xl">¿Con quién?</p>
      <ul className="mt-5 grid grid-cols-2 gap-2.5">
        {BARBERS.map((b, i) => (
          <li key={b.id} className={`border p-2 ${i === 1 ? 'border-roble bg-roble/15' : 'border-crema/15'}`}>
            <img src={b.photo} alt="" className="aspect-[4/3] w-full object-cover object-[50%_22%]" />
            <span className="mt-2 block text-sm font-semibold">{b.firstName}</span>
            <span className="block text-[0.7rem] leading-tight text-piedra">{b.short}</span>
          </li>
        ))}
      </ul>
      <span className="mt-2.5 flex min-h-10 items-center justify-center border border-dashed border-crema/30 text-xs text-crema/75">
        El primero libre
      </span>
    </div>
  )
}

function ScreenTime() {
  const days = [
    ['Lun', '9'],
    ['Mar', '10'],
    ['Mié', '11'],
    ['Jue', '12'],
    ['Vie', '13'],
  ]
  const times = ['15:00', '15:45', '16:30', '17:15', '18:00', '18:45', '19:30', '20:15', '20:30']
  const taken = new Set(['15:00', '17:15', '18:00', '20:15'])
  return (
    <div className="flex h-full flex-col">
      <p className="font-display text-2xl">¿Cuándo?</p>
      <ul className="mt-4 grid grid-cols-5 gap-1.5 text-center">
        {days.map(([d, n], i) => (
          <li key={d} className={`py-2 ${i === 1 ? 'bg-roble text-tinta' : 'bg-crema/8 text-crema/80'}`}>
            <span className="block text-[0.65rem] uppercase tracking-wider">{d}</span>
            <span className="block font-mono text-base font-semibold">{n}</span>
          </li>
        ))}
      </ul>
      <ul className="mt-4 grid grid-cols-3 gap-1.5">
        {times.map((t) => (
          <li
            key={t}
            className={`py-2.5 text-center font-mono text-sm ${
              t === '16:30'
                ? 'bg-roble font-semibold text-tinta'
                : taken.has(t)
                  ? 'text-crema/25 line-through'
                  : 'border border-crema/20 text-crema'
            }`}
          >
            {t}
          </li>
        ))}
      </ul>
      <p className="mt-auto flex items-center gap-2 border border-libre/60 bg-libre/20 px-3 py-2.5 text-xs text-crema">
        <Clock size={14} aria-hidden /> Te guardamos las 16:30 por <span className="font-mono font-semibold">4:52</span>
      </p>
    </div>
  )
}

function ScreenTicket() {
  return (
    <div className="flex h-full flex-col">
      <p className="font-display text-2xl">Tu cita está reservada</p>
      <div className="relative mt-5 bg-crema px-4 pb-4 pt-5 text-tinta">
        <p className="text-[0.7rem] uppercase tracking-[0.2em] text-tinta/60">Código</p>
        <p className="font-mono text-[1.9rem] font-semibold tracking-[0.06em]">DB-7K3Q9</p>
        <div className="my-4 border-t border-dashed border-tinta/30" />
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-tinta/60">Servicio</dt>
          <dd>Corte y barba</dd>
          <dt className="text-tinta/60">Barbero</dt>
          <dd>Diego</dd>
          <dt className="text-tinta/60">Cuándo</dt>
          <dd>Mar 10, 16:30</dd>
          <dt className="text-tinta/60">Total</dt>
          <dd className="font-mono">S/ 58</dd>
        </dl>
        <span aria-hidden className="absolute -left-2 top-[4.6rem] size-4 rounded-full bg-humo" />
        <span aria-hidden className="absolute -right-2 top-[4.6rem] size-4 rounded-full bg-humo" />
      </div>
      <span className="mt-auto flex min-h-11 items-center justify-center gap-2 bg-libre text-sm font-semibold text-crema">
        <MessageCircle size={16} aria-hidden /> Enviar a WhatsApp
      </span>
    </div>
  )
}

const SCREENS = [ScreenService, ScreenBarber, ScreenTime, ScreenTicket]

export function Steps() {
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(true)
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.4 })
  const reduce = useReducedMotion()
  const running = auto && inView && !reduce

  useEffect(() => {
    if (!running) return
    const t = window.setTimeout(() => setActive((a) => (a + 1) % STEPS.length), STEP_MS)
    return () => window.clearTimeout(t)
  }, [running, active])

  const pick = (i: number) => {
    setAuto(false)
    setActive(i)
  }
  const Screen = SCREENS[active]

  return (
    <section id="como-reservar" className="overflow-hidden bg-crema py-24 text-tinta sm:py-32" aria-labelledby="pasos-title">
      <div ref={ref} className="mx-auto grid max-w-[90rem] items-center gap-14 px-4 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="lg:col-span-6">
          <h2 id="pasos-title" className="font-display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1] tracking-[-0.02em]">
            Tu cita en cuatro pasos
          </h2>
          <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-tinta/75">
            Así se ve la reserva en tu celular. Toma un minuto y no pagas nada en línea.
          </p>

          <ol className="mt-10" aria-label="Pasos de la reserva">
            {STEPS.map((s, i) => {
              const on = i === active
              return (
                <li key={s.title} className="border-t border-nogal/25 last:border-b">
                  <button
                    type="button"
                    onClick={() => pick(i)}
                    aria-current={on ? 'step' : undefined}
                    className="group grid w-full grid-cols-[3.5rem_1fr] items-baseline gap-x-4 py-5 text-left"
                  >
                    <span
                      className={`tabular font-display text-5xl leading-none transition-colors duration-300 ${on ? 'text-nogal' : 'text-nogal/30 group-hover:text-nogal/60'}`}
                    >
                      {i + 1}
                    </span>
                    <span>
                      <span className={`block font-display text-2xl leading-tight transition-colors ${on ? 'text-tinta' : 'text-tinta/55'}`}>
                        {s.title}
                      </span>
                      <span
                        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out-expo ${on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                      >
                        <span className="overflow-hidden">
                          <span className="block pt-2 leading-relaxed text-tinta/75">{s.text}</span>
                        </span>
                      </span>
                      {on && running && (
                        <span className="mt-4 block h-0.5 w-full bg-nogal/15" aria-hidden>
                          <span key={active} className="block h-full bg-nogal [animation:step-progress_var(--d)_linear_forwards]" style={{ ['--d' as string]: `${STEP_MS}ms` }} />
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          <Link
            to="/reservar"
            className="mt-10 inline-flex min-h-13 items-center bg-nogal px-7 text-lg font-semibold text-crema transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-nogal-2 active:translate-y-0"
          >
            Empezar mi reserva
          </Link>
        </div>

        {/* Teléfono con la pantalla del paso activo */}
        <div className="relative lg:col-span-5 lg:col-start-8">
          <div aria-hidden className="absolute inset-x-6 top-10 -z-0 h-[85%] bg-nogal/90 sm:inset-x-14" />
          <div
            className="relative mx-auto w-full max-w-[22rem] rounded-[2.6rem] border border-tinta/40 bg-tinta p-3 shadow-[0_30px_60px_-20px_rgba(30,26,22,0.55)]"
            role="img"
            aria-label={`Vista de ejemplo de la reserva: ${STEPS[active].title}`}
          >
            <div className="relative h-[34rem] overflow-hidden rounded-[2rem] bg-humo px-5 pb-5 pt-10 text-crema">
              <span aria-hidden className="absolute left-1/2 top-3 h-5 w-24 -translate-x-1/2 rounded-full bg-tinta" />
              <div className="mb-5 flex gap-1.5" aria-hidden>
                {STEPS.map((_, i) => (
                  <span key={i} className={`h-1 flex-1 transition-colors duration-300 ${i <= active ? 'bg-roble' : 'bg-crema/15'}`} />
                ))}
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={active}
                  className="h-[calc(100%-1.75rem)]"
                  initial={reduce ? false : { opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -24 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Screen />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
