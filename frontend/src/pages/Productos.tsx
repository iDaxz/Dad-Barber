import { Link, useSearchParams } from 'react-router-dom'
import { BarraCategorias } from '../components/BarraCategorias'
import { ProductVisual } from '../components/ProductVisual'
import { Reveal } from '../components/ui/Reveal'
import { LoadError, Skeleton } from '../components/ui/States'
import { CATEGORIAS, soles, useApi, type ApiProducto } from '../lib/api'

function Tarjeta({ p, i }: { p: ApiProducto; i: number }) {
  return (
    <Reveal as="li" delay={Math.min((i % 3) * 0.07, 0.15)} y={22} className="flex flex-col">
      <Link to={`/productos/${p.id}`} className="group block">
        <div className="relative">
          <ProductVisual p={p} className="aspect-square" />
          {!p.disponible && (
            <span className="absolute left-3 top-3 bg-tinta px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-crema">
              Agotado por ahora
            </span>
          )}
        </div>
        <div className="mt-6 text-center">
          <h2 className="font-display text-[1.35rem] font-bold leading-tight sm:text-[1.6rem]">{p.nombre}</h2>
          <p className="mx-auto mt-2 max-w-[28ch] text-[0.95rem] leading-snug text-tinta/65">{p.lema}</p>
          <p className="tabular mt-3 font-mono text-[1.05rem] font-semibold" data-assumed>
            {soles(p.precio)} <span className="font-normal text-tinta/50">· {p.tamano}</span>
          </p>
        </div>
      </Link>
    </Reveal>
  )
}

export default function Productos() {
  const productos = useApi<ApiProducto[]>('/productos')
  const [params] = useSearchParams()
  const filtro = CATEGORIAS.find((c) => c === params.get('categoria')) ?? null

  const lista = productos.status === 'ready' ? productos.data.filter((p) => !filtro || p.categoria === filtro) : []
  const contar = (c: typeof filtro) =>
    productos.status === 'ready' ? productos.data.filter((p) => !c || p.categoria === c).length : null

  return (
    <div className="min-h-[100svh] bg-crema text-tinta">
      <header className="px-4 pb-8 pt-28 text-center sm:pt-32">
        <nav aria-label="Ruta" className="text-[0.8rem] text-tinta/60">
          <Link to="/" className="hover:text-tinta hover:underline">
            Inicio
          </Link>
          <span className="mx-2" aria-hidden>
            /
          </span>
          <span aria-current="page">Productos{filtro ? ` · ${filtro}` : ''}</span>
        </nav>
        <h1 className="mt-4 font-display text-[clamp(2rem,3.4vw,2.75rem)] font-medium leading-tight">
          Productos para cabello y barba
        </h1>
      </header>

      <BarraCategorias activa={filtro} conteo={contar} />

      <section aria-label="Catálogo" className="mx-auto max-w-[90rem] px-4 pb-24 pt-14 sm:px-8 sm:pb-32 sm:pt-20 lg:px-12">
        {productos.status === 'loading' && (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-3 lg:gap-x-10" aria-busy="true" aria-label="Cargando productos">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="flex flex-col items-center">
                <Skeleton className="aspect-square w-full bg-crema-2" />
                <Skeleton className="mt-6 h-7 w-1/2 bg-crema-2" />
                <Skeleton className="mt-3 h-4 w-2/3 bg-crema-2" />
                              </li>
            ))}
          </ul>
        )}
        {productos.status === 'error' && <LoadError error={productos.error} retry={productos.retry} tone="light" />}
        {productos.status === 'ready' && (
          <ul key={filtro ?? 'todos'} className="grid grid-cols-2 gap-x-5 gap-y-16 lg:grid-cols-3 lg:gap-x-10">
            {lista.map((p, i) => (
              <Tarjeta key={p.id} p={p} i={i} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
