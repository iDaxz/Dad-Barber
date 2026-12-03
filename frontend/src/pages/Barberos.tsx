import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Photo } from '../components/ui/Photo'
import { Reveal } from '../components/ui/Reveal'
import { LoadError, Skeleton } from '../components/ui/States'
import { DIAS_LETRA, diaRelativo, diasTexto, useApi, type ApiBarbero, type ApiProxima, type Remote } from '../lib/api'

/*
 * Barberos (referencia: perfiles grandes que alternan foto y texto sobre un fondo
 * oscuro con una foto difuminada).
 */

const NOMBRE_DIA = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

function proximaDe(proximas: Remote<ApiProxima[]>, id: string) {
  return proximas.status === 'ready' ? proximas.data.find((x) => x.barberoId === id) : undefined
}

function HoraLibre({ proximas, id, compacta = false }: { proximas: Remote<ApiProxima[]>; id: string; compacta?: boolean }) {
  if (proximas.status === 'loading') return <Skeleton className={compacta ? 'mt-1 h-4 w-24' : 'h-6 w-32'} />
  const p = proximaDe(proximas, id)
  if (!p?.fecha || !p.hora) return <span className="text-crema/55">{proximas.status === 'error' ? 'Agenda no disponible' : 'Sin horas pronto'}</span>
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <span className="size-1.5 rounded-full bg-libre" aria-hidden />
      <span className={compacta ? 'text-crema/70' : 'text-crema/80'}>{diaRelativo(p.fecha)}</span>
      <span className={`tabular font-mono ${compacta ? 'text-crema' : 'text-lg text-crema'}`}>{p.hora}</span>
    </span>
  )
}

function Semana({ dias }: { dias: number[] }) {
  return (
    <ol className="flex gap-1" aria-label={`Atiende: ${diasTexto(dias)}`}>
      {[1, 2, 3, 4, 5, 6, 7].map((d) => {
        const on = dias.includes(d)
        return (
          <li
            key={d}
            title={`${NOMBRE_DIA[d]}: ${on ? 'atiende' : d === 7 ? 'local cerrado' : 'libre'}`}
            className={`grid size-7 place-items-center text-[0.7rem] font-semibold ${
              on ? 'bg-roble text-tinta' : 'border border-crema/15 text-crema/35'
            }`}
            aria-hidden
          >
            {DIAS_LETRA[d]}
          </li>
        )
      })}
    </ol>
  )
}

const NUMEROS = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']

/**
 * Título según cuántos barberos hay en la web además del maestro (el primero del equipo),
 * para que siga siendo cierto si se agrega u oculta a alguien desde el panel.
 * null = todavía cargando: sin número.
 */
function titulo(formados: number | null) {
  const cola = <span className="italic text-roble-2">que formó</span>
  if (formados === null) return <>Un maestro y los barberos {cola}</>
  if (formados <= 0) return <>Un maestro y <span className="italic text-roble-2">su oficio</span></>
  if (formados === 1) return <>Un maestro y el barbero {cola}</>
  return (
    <>
      Un maestro y los {NUMEROS[formados] ?? formados} barberos {cola}
    </>
  )
}

/** Perfil grande. Los impares van con la foto a la derecha. */
function Perfil({ b, i, proximas }: { b: ApiBarbero; i: number; proximas: Remote<ApiProxima[]> }) {
  const derecha = i % 2 === 1
  return (
    <article id={b.id} className="scroll-mt-28" aria-labelledby={`nombre-${b.id}`}>
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
        <Reveal y={36} className={`lg:col-span-5 ${derecha ? 'lg:order-2 lg:col-start-8' : ''}`}>
          <Photo
            frameClassName="aspect-[4/5] w-full"
            src={b.foto}
            alt={`Retrato de ${b.nombre}`}
            className="size-full object-cover object-[50%_25%]"
          />
        </Reveal>

        <Reveal delay={0.08} className={`lg:col-span-6 ${derecha ? 'lg:order-1 lg:col-start-1' : 'lg:col-start-7'}`}>
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.28em] text-roble">{i === 0 ? 'El maestro' : b.etiqueta}</p>
          <h2
            id={`nombre-${b.id}`}
            className="mt-3 font-display text-[clamp(2.75rem,5vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.02em]"
          >
            {b.nombre}
          </h2>
          <p className="mt-2 text-sm text-crema/55">{b.cargo}</p>

          <div className="mt-7 max-w-[52ch] space-y-4 text-[1.05rem] leading-relaxed text-crema/80">
            {b.bio.map((parrafo) => (
              <p key={parrafo.slice(0, 24)}>{parrafo}</p>
            ))}
          </div>

          {/* Lo práctico: días, próxima hora y reservar */}
          <div className="mt-8 grid gap-5 border-t border-crema/15 pt-6 sm:grid-cols-2">
            <div>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-crema/50">Atiende</p>
              <div className="mt-2.5">
                <Semana dias={b.dias} />
              </div>
              <p className="mt-2 text-sm text-crema/55">{diasTexto(b.dias)}</p>
            </div>
            <div>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-crema/50">Próxima hora libre</p>
              <p className="mt-2.5">
                <HoraLibre proximas={proximas} id={b.id} />
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              to={`/reservar?barbero=${b.id}`}
              className="group inline-flex min-h-12 items-center gap-2 bg-roble px-6 font-semibold text-tinta transition-colors hover:bg-roble-2"
            >
              Reservar con {b.nombreCorto}
              <ArrowRight size={18} strokeWidth={1.75} className="transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        </Reveal>
      </div>
    </article>
  )
}

export default function Barberos() {
  const barberos = useApi<ApiBarbero[]>('/barberos')
  const proximas = useApi<ApiProxima[]>('/barberos/proximas')

  return (
    <div className="relative isolate">
      {/* Fondo: el local, difuminado y oscuro (como la referencia) */}
      <div aria-hidden className="fixed inset-0 -z-10">
        <img src="/img/historia-puerta.webp" alt="" className="size-full scale-110 object-cover blur-2xl" />
        <div className="absolute inset-0 bg-ebano/85" />
      </div>

      <header className="mx-auto max-w-[90rem] px-4 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-40 lg:px-12">
        <Reveal>
          <h1 className="max-w-[16ch] font-display text-[clamp(2.75rem,7vw,6rem)] font-medium leading-[0.95] tracking-[-0.025em]">
            {titulo(barberos.status === 'ready' ? barberos.data.length - 1 : null)}
          </h1>
        </Reveal>
      </header>

      {barberos.status === 'loading' && (
        <div className="mx-auto max-w-[90rem] px-4 pb-28 sm:px-8 lg:px-12" aria-busy="true" aria-label="Cargando barberos">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <Skeleton className="aspect-[4/5] lg:col-span-5" />
            <div className="lg:col-span-6 lg:col-start-7 lg:self-center">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-4 h-14 w-2/3" />
              <Skeleton className="mt-8 h-28 w-full" />
            </div>
          </div>
        </div>
      )}
      {barberos.status === 'error' && (
        <div className="mx-auto max-w-[90rem] px-4 pb-28 sm:px-8 lg:px-12">
          <LoadError error={barberos.error} retry={barberos.retry} />
        </div>
      )}

      {barberos.status === 'ready' && (
        <section aria-label="Perfiles" className="mx-auto max-w-[90rem] space-y-28 px-4 pb-28 sm:px-8 sm:pb-36 lg:space-y-36 lg:px-12">
          {barberos.data.map((b, i) => (
            <Perfil key={b.id} b={b} i={i} proximas={proximas} />
          ))}
        </section>
      )}
    </div>
  )
}
