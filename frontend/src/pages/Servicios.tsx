import { ArrowRight, Baby, Check, Clock, CreditCard, MessageCircle, Package, Plus, Timer, type LucideIcon } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/ui/Reveal'
import { Photo } from '../components/ui/Photo'
import { LoadError, Skeleton } from '../components/ui/States'
import { waLink } from '../data/shop'
import { soles, useApi, type ApiServicio } from '../lib/api'

const EASE = [0.16, 1, 0.3, 1] as const

/* ---------------------------------------------------------------------------
 * Arma tu visita: eliges un servicio (foto grande), sumas el lavado si quieres,
 * y el ticket muestra cuánto dura, cuánto cuesta y te lleva a reservar.
 * ------------------------------------------------------------------------- */

function TarjetaServicio({ s, activo, onElegir, i }: { s: ApiServicio; activo: boolean; onElegir: () => void; i: number }) {
  return (
    <Reveal as="li" delay={Math.min((i % 3) * 0.06, 0.12)} y={20}>
      <button
        type="button"
        onClick={onElegir}
        aria-pressed={activo}
        className={`group relative block w-full overflow-hidden text-left outline-offset-4 transition-[box-shadow,transform] duration-300 ${
          activo ? 'shadow-[0_0_0_2px_var(--color-roble)]' : 'hover:-translate-y-0.5'
        }`}
      >
        <Photo
          frameClassName="aspect-[4/5] w-full"
          src={s.foto ?? ''}
          alt=""
          className="size-full object-cover group-hover:scale-[1.04]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,16,13,0)_35%,rgba(20,16,13,0.92)_100%)] transition-opacity duration-500 group-hover:opacity-100"
        />
        {/* Marca de elegido */}
        <span
          aria-hidden
          className={`absolute right-3 top-3 grid size-9 place-items-center rounded-full border transition-colors duration-300 ${
            activo ? 'border-roble bg-roble text-tinta' : 'border-crema/60 bg-ebano/40 text-transparent backdrop-blur-sm'
          }`}
        >
          <Check size={18} strokeWidth={2} />
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
          <span className="block font-display text-[1.35rem] leading-tight text-crema sm:text-[1.7rem]">{s.nombre}</span>
          <span className="tabular mt-2 flex items-center gap-3 font-mono text-sm text-crema/85" data-assumed>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={14} strokeWidth={1.75} aria-hidden />
              {s.minutos} min
            </span>
            <span className="text-roble-2">{soles(s.precio)}</span>
          </span>
          <span className="mt-2 hidden max-h-0 overflow-hidden text-[0.92rem] leading-snug text-crema/80 opacity-0 transition-all duration-500 group-hover:max-h-24 group-hover:opacity-100 sm:block">
            {s.detalle}
          </span>
        </div>
      </button>
    </Reveal>
  )
}

function Ticket({ s, extra, conExtra, setConExtra }: { s: ApiServicio; extra?: ApiServicio; conExtra: boolean; setConExtra: (v: boolean) => void }) {
  const reduce = useReducedMotion()
  const minutos = s.minutos + (conExtra && extra ? extra.minutos : 0)
  const total = s.precio + (conExtra && extra ? extra.precio : 0)
  const ESCALA = 80 // minutos que llenan la barra
  const url = `/reservar?servicio=${s.id}${conExtra && extra ? `&extra=${extra.id}` : ''}`

  return (
    <div className="bg-crema text-tinta shadow-[0_30px_60px_-28px_rgba(0,0,0,0.8)]">
      <div className="px-6 pb-5 pt-6">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-nogal">Tu visita</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={s.id}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <p className="mt-2 font-display text-[2rem] leading-tight">{s.nombre}</p>
            <p className="mt-2 text-[0.95rem] leading-snug text-tinta/70">{s.detalle}</p>
          </motion.div>
        </AnimatePresence>

        {extra && (
          <button
            type="button"
            role="switch"
            aria-checked={conExtra}
            onClick={() => setConExtra(!conExtra)}
            className="mt-5 flex w-full items-center justify-between gap-4 border border-tinta/15 px-4 py-3 text-left transition-colors hover:border-nogal"
          >
            <span>
              <span className="flex items-center gap-2 font-semibold">
                <Plus size={16} strokeWidth={2} className="text-nogal" aria-hidden />
                {extra.nombre}
              </span>
              <span className="tabular mt-0.5 block font-mono text-xs text-tinta/60">
                +{extra.minutos} min · +{soles(extra.precio)}
              </span>
            </span>
            <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${conExtra ? 'bg-nogal' : 'bg-tinta/20'}`} aria-hidden>
              <span
                className={`absolute top-0.5 size-5 rounded-full bg-crema shadow transition-transform duration-300 ${
                  conExtra ? 'translate-x-[1.375rem]' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        )}

        {/* Barra de tiempo */}
        <div className="mt-6">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-tinta/60">Tiempo en el sillón</span>
            <span className="tabular font-mono font-semibold">{minutos} min</span>
          </div>
          <div className="mt-2 flex h-2.5 overflow-hidden bg-tinta/10" aria-hidden>
            <motion.span
              className="h-full bg-roble"
              animate={{ width: `${(s.minutos / ESCALA) * 100}%` }}
              transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
            />
            <motion.span
              className="h-full bg-laton"
              animate={{ width: conExtra && extra ? `${(extra.minutos / ESCALA) * 100}%` : '0%' }}
              transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
            />
          </div>
          <div className="tabular mt-1 flex justify-between font-mono text-[0.65rem] text-tinta/40" aria-hidden>
            <span>0</span>
            <span>20</span>
            <span>40</span>
            <span>60</span>
            <span>80</span>
          </div>
        </div>
      </div>

      {/* Corte del ticket */}
      <div className="relative border-t-2 border-dashed border-tinta/20" aria-hidden>
        <span className="absolute -left-3 -top-3 size-6 rounded-full bg-ebano" />
        <span className="absolute -right-3 -top-3 size-6 rounded-full bg-ebano" />
      </div>

      <div className="px-6 pb-6 pt-5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-tinta/60">Total, pagas en el local</span>
          <span className="tabular font-mono text-3xl font-semibold" data-assumed aria-live="polite">
            {soles(total)}
          </span>
        </div>
        <Link
          to={url}
          className="group mt-5 flex min-h-13 items-center justify-between bg-ebano px-5 font-semibold text-crema transition-colors hover:bg-nogal"
        >
          Reservar {s.nombre.toLowerCase()}
          <ArrowRight size={18} strokeWidth={1.5} className="transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
        <p className="mt-3 text-center text-xs text-tinta/55">Efectivo, tarjeta, Yape o Plin</p>
      </div>
    </div>
  )
}

function ArmaTuVisita({ servicios }: { servicios: ApiServicio[] }) {
  const principales = servicios.filter((s) => !s.complemento)
  const extra = servicios.find((s) => s.complemento)
  const [elegido, setElegido] = useState(principales[0]?.id)
  const [conExtra, setConExtra] = useState(false)
  const actual = principales.find((s) => s.id === elegido) ?? principales[0]
  if (!actual) return null

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-8 xl:grid-cols-3">
        {principales.map((s, i) => (
          <TarjetaServicio key={s.id} s={s} i={i} activo={s.id === actual.id} onElegir={() => setElegido(s.id)} />
        ))}
      </ul>
      {/* Celular: resumen fijo abajo mientras recorres los servicios */}
      <div className="sticky bottom-3 z-30 -mb-4 lg:hidden">
        <Link
          to={`/reservar?servicio=${actual.id}${conExtra && extra ? `&extra=${extra.id}` : ''}`}
          className="flex min-h-15 items-center justify-between gap-3 bg-roble px-4 py-2 text-tinta shadow-[0_12px_30px_-10px_rgba(0,0,0,0.7)]"
        >
          <span className="min-w-0">
            <span className="block truncate font-semibold">{actual.nombre}{conExtra && extra ? ' + lavado' : ''}</span>
            <span className="tabular block font-mono text-xs text-tinta/70">
              {actual.minutos + (conExtra && extra ? extra.minutos : 0)} min · {soles(actual.precio + (conExtra && extra ? extra.precio : 0))}
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold">
            Reservar
            <ArrowRight size={18} strokeWidth={1.75} aria-hidden />
          </span>
        </Link>
      </div>
      <div className="lg:col-span-4">
        <div className="lg:sticky lg:top-28">
          <Ticket s={actual} extra={extra} conExtra={conExtra} setConExtra={setConExtra} />
        </div>
      </div>

    </div>
  )
}

/* ---------------------------------------------------------------------------
 * Preguntas frecuentes
 * ------------------------------------------------------------------------- */

const FAQ: { q: string; a: string; icon: LucideIcon }[] = [
  { q: '¿Puedo ir sin cita?', a: 'Sí, si hay un sillón libre. En hora punta (sábado por la tarde) la espera puede pasar de una hora; con cita no esperas.', icon: Clock },
  { q: '¿Qué pasa si llego tarde?', a: 'Te esperamos 10 minutos. Después liberamos la hora para quien está esperando.', icon: Timer },
  { q: '¿Cómo cancelo?', a: 'Escríbenos por WhatsApp con tu código, hasta 2 horas antes.', icon: MessageCircle },
  { q: '¿Cómo pago?', a: 'En el local: efectivo, tarjeta, Yape o Plin. La web no cobra nada.', icon: CreditCard },
  { q: '¿Atienden niños?', a: 'Sí, hasta 12 años con el corte infantil. Un adulto se queda en el local.', icon: Baby },
  { q: '¿Cómo recibo un producto?', a: 'Lo pides por WhatsApp y lo recoges en la barbería. Si necesitas envío, lo coordinamos por el mismo chat.', icon: Package },
]

function Preguntas() {
  const [abierta, setAbierta] = useState(0)
  const reduce = useReducedMotion()

  return (
    <section className="border-t border-laton/25 py-24 sm:py-32" aria-labelledby="faq-title">
      <div className="mx-auto grid max-w-[90rem] gap-12 px-4 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
        <Reveal className="lg:col-span-4">
          <h2 id="faq-title" className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.02] tracking-[-0.015em]">
            Preguntas <span className="italic text-roble-2">frecuentes</span>
          </h2>
          <a
            href={waLink('Hola Dad Barber, tengo una pregunta:')}
            target="_blank"
            rel="noreferrer"
            className="group mt-6 inline-flex min-h-11 items-center gap-2 text-crema/75 underline-offset-4 hover:text-crema hover:underline"
          >
            <MessageCircle size={17} strokeWidth={1.5} className="text-roble" aria-hidden />
            ¿Otra duda? Escríbenos por WhatsApp
          </a>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-8">
          <ul className="border-b border-laton/25">
            {FAQ.map(({ q, a, icon: Icon }, i) => {
              const open = abierta === i
              return (
                <li
                  key={q}
                  className={`relative border-t border-laton/25 transition-colors duration-500 ${open ? 'bg-humo/70' : ''}`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-y-0 left-0 w-0.5 origin-top bg-roble transition-transform duration-500 ${open ? 'scale-y-100' : 'scale-y-0'}`}
                  />
                  <h3>
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`faq-${i}`}
                      onClick={() => setAbierta(open ? -1 : i)}
                      className="group flex min-h-18 w-full items-center gap-4 px-4 py-5 text-left sm:gap-6 sm:px-6"
                    >
                      <span className="tabular w-6 shrink-0 font-mono text-xs text-laton" aria-hidden>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <Icon
                        size={20}
                        strokeWidth={1.5}
                        className={`hidden shrink-0 transition-colors sm:block ${open ? 'text-roble' : 'text-crema/45'}`}
                        aria-hidden
                      />
                      <span
                        className={`flex-1 font-display text-[1.3rem] leading-snug transition-colors sm:text-[1.5rem] ${
                          open ? 'text-crema' : 'text-crema/80 group-hover:text-crema'
                        }`}
                      >
                        {q}
                      </span>
                      <Plus
                        size={20}
                        strokeWidth={1.5}
                        className={`shrink-0 transition-transform duration-500 ${open ? 'rotate-45 text-roble' : 'text-crema/50'}`}
                        aria-hidden
                      />
                    </button>
                  </h3>
                  <div
                    id={`faq-${i}`}
                    className={`grid transition-[grid-template-rows] ${reduce ? '' : 'duration-500 ease-out-expo'} ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-[58ch] pb-6 pl-14 pr-6 text-[1.05rem] leading-relaxed text-crema/70 sm:pl-[7.25rem]">{a}</p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------------------
 * Página
 * ------------------------------------------------------------------------- */

export default function Servicios() {
  const servicios = useApi<ApiServicio[]>('/servicios')

  return (
    <>
      <header className="mx-auto max-w-[90rem] px-4 pb-12 pt-32 sm:px-8 sm:pb-16 sm:pt-40 lg:px-12">
        <Reveal>
          <h1 className="max-w-[14ch] font-display text-[clamp(3rem,8vw,7rem)] font-medium leading-[0.92] tracking-[-0.03em]">
            Elige cómo quieres <span className="italic text-roble-2">salir de aquí.</span>
          </h1>
        </Reveal>
      </header>

      <section aria-label="Arma tu visita" className="mx-auto max-w-[90rem] px-4 pb-24 sm:px-8 sm:pb-32 lg:px-12">
        {servicios.status === 'loading' && (
          <div className="grid gap-10 lg:grid-cols-12" aria-busy="true" aria-label="Cargando servicios">
            <div className="grid grid-cols-2 gap-4 lg:col-span-8 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="aspect-[4/5]" />
              ))}
            </div>
            <Skeleton className="h-[30rem] lg:col-span-4" />
          </div>
        )}
        {servicios.status === 'error' && <LoadError error={servicios.error} retry={servicios.retry} />}
        {servicios.status === 'ready' && <ArmaTuVisita servicios={servicios.data} />}
      </section>

      <Preguntas />
    </>
  )
}
