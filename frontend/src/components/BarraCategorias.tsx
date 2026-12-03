import { Link } from 'react-router-dom'
import { CATEGORIAS, type Categoria } from '../lib/api'

/**
 * Barra oscura de categorías a todo el ancho (catálogo y ficha de producto).
 * Cada categoría es un enlace: se puede compartir y funciona con "atrás".
 */
export function BarraCategorias({ activa, conteo }: { activa: Categoria | null; conteo?: (c: Categoria | null) => number | null }) {
  return (
    <nav aria-label="Categorías de productos" className="bg-ebano text-crema">
      <ul className="mx-auto flex max-w-[90rem] justify-start gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:justify-center sm:px-8 lg:px-12 [&::-webkit-scrollbar]:hidden">
        {([null, ...CATEGORIAS] as (Categoria | null)[]).map((c) => {
          const on = activa === c
          const n = conteo?.(c) ?? null
          return (
            <li key={c ?? 'todos'} className="shrink-0">
              <Link
                to={c ? `/productos?categoria=${c}` : '/productos'}
                aria-current={on ? 'page' : undefined}
                preventScrollReset
                className={`relative flex min-h-14 items-center gap-2 px-4 text-[0.8rem] uppercase tracking-[0.18em] transition-colors sm:px-6 ${
                  on ? 'font-bold text-crema' : 'font-medium text-crema/55 hover:text-crema'
                } after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:origin-center after:bg-roble after:transition-transform sm:after:inset-x-6 ${
                  on ? 'after:scale-x-100' : 'after:scale-x-0'
                }`}
              >
                {c ?? 'Todos'}
                {n !== null && <span className="tabular font-mono text-[0.7rem] tracking-normal text-crema/40">{n}</span>}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
