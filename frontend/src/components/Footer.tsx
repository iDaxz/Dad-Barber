import { Link } from 'react-router-dom'
import { Emblema, NombreMarca } from './Logo'
import { Reveal } from './ui/Reveal'
import { HOURS_TABLE, PHOTO_CREDITS, SHOP } from '../data/shop'

const LINKS = [
  ['/', 'Inicio'],
  ['/servicios', 'Servicios'],
  ['/productos', 'Productos'],
  ['/barberos', 'Barberos'],
] as const

const YEAR = new Date().getFullYear()

/*
 * Footer al estilo de la referencia (CRISP): columnas finas de datos arriba,
 * el nombre gigante de borde a borde y líneas verticales que recorren todo el bloque.
 */
export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-laton/25 bg-ebano pb-28 text-crema md:pb-0">
      {/* Líneas verticales de la retícula */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 mx-auto grid max-w-[90rem] grid-cols-2 px-4 sm:px-8 md:grid-cols-4 lg:px-12">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`border-l border-laton/15 last:border-r ${i > 1 ? 'max-md:hidden' : ''}`} />
        ))}
      </div>

      <div className="mx-auto max-w-[90rem] px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-2 gap-y-10 pt-10 text-[0.9rem] leading-snug md:grid-cols-4">
          <div className="pl-3 pr-4">
            <p className="font-display text-lg italic text-roble-2">{SHOP.district}</p>
            <p className="mt-3 text-crema/70">Barbería ficticia, proyecto de portafolio.</p>
          </div>

          <dl className="pl-3 pr-4" data-assumed>
            {HOURS_TABLE.map((h) => (
              <div key={h.days} className="mb-1.5">
                <dt className="inline text-crema/70">{h.days}: </dt>
                <dd className="tabular inline font-mono text-[0.82rem]">{h.hours}</dd>
              </div>
            ))}
          </dl>

          <ul className="pl-3 pr-4">
            {LINKS.map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="inline-flex min-h-9 items-center text-crema/80 hover:text-crema hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="pl-3 pr-4">
            <details className="group">
              <summary className="cursor-pointer list-none text-crema/70 hover:text-crema [&::-webkit-details-marker]:hidden">
                Fotos vía Unsplash · video vía Mixkit <span className="inline-block transition-transform group-open:rotate-45">+</span>
              </summary>
              <ul className="mt-2 text-xs leading-6 text-crema/60">
                {PHOTO_CREDITS.map((c) => (
                  <li key={c.file}>
                    <a href={c.url} target="_blank" rel="noreferrer" className="hover:text-crema hover:underline">
                      {c.author}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </div>

        {/* El logo: emblema arriba y el nombre de borde a borde */}
        <Reveal y={70} className="mt-14 sm:mt-20">
          <Link
            to="/"
            aria-label="Dad Barber, volver al inicio"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex flex-col items-center gap-[clamp(1.5rem,3vw,3rem)] px-3 transition-opacity hover:opacity-85"
          >
            {/* el fondo tapa la línea vertical del centro detrás del emblema */}
            <span className="relative bg-ebano px-[clamp(1rem,2.5vw,2rem)] py-2">
              <Emblema className="h-auto w-[clamp(5.5rem,12vw,11rem)]" />
            </span>
            <NombreMarca className="h-auto w-full" />
          </Link>
          <p className="sr-only">{SHOP.name}</p>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 items-end gap-y-4 pb-6 text-xs text-crema/60 md:grid-cols-4">
          <p className="pl-3">© {YEAR} {SHOP.name}</p>
          <p className="pl-3">Hecho en Lima</p>
          <p className="pl-3 max-md:hidden">Fotos de stock con licencia</p>
          <div className="col-span-2 hidden justify-end md:col-span-1 md:flex">
            <Link
              to="/reservar"
              className="inline-flex min-h-12 items-center bg-roble px-5 text-[0.8rem] font-bold uppercase tracking-[0.14em] text-tinta transition-colors hover:bg-roble-2"
            >
              Reservar cita
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
