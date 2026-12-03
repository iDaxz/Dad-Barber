import { Link } from 'react-router-dom'
import { Photo } from '../ui/Photo'
import { Reveal } from '../ui/Reveal'
import { PRODUCTS, soles } from '../../data/shop'

export function Products() {
  // Destacados fijos en Inicio
  const DESTACADOS = ['pomada-mate', 'aceite-barba', 'balsamo-barba']
  const featured = DESTACADOS.map((id) => PRODUCTS.find((p) => p.id === id)!).filter((p) => p?.photo)

  return (
    <section id="productos" className="bg-humo py-24 sm:py-32" aria-labelledby="productos-title">
      <div className="mx-auto max-w-[90rem] px-4 sm:px-8 lg:px-12">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 id="productos-title" className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.02] tracking-[-0.015em]">
              Productos para cabello y barba
            </h2>
            <p className="mt-5 max-w-[50ch] text-lg leading-relaxed text-crema/80">
              Los mismos que usamos en el sillón. Los pides por WhatsApp y los recoges en la barbería.
            </p>
          </div>
          <Link
            to="/productos"
            className="inline-flex min-h-11 items-center border border-roble/50 px-5 font-semibold transition-colors hover:border-roble hover:bg-roble hover:text-tinta"
          >
            Ver los productos
          </Link>
        </Reveal>

        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {featured.map((p, i) => (
            <Reveal as="li" key={p.id} delay={i * 0.1}>
              <Link to={`/productos/${p.id}`} className="group block bg-ebano transition-transform duration-300 hover:-translate-y-0.5">
                <Photo
                  frameClassName="aspect-square"
                  src={p.photo}
                  alt={p.photoAlt}
                  className="size-full object-cover group-hover:scale-[1.03]"
                />
                <div className="flex items-baseline justify-between gap-4 p-5">
                  <div>
                    <h3 className="font-display text-2xl leading-tight">{p.name}</h3>
                    <p className="mt-1 text-sm text-piedra">
                      {p.category} · {p.size}
                    </p>
                  </div>
                  <p className="tabular text-xl font-semibold text-roble" data-assumed>
                    {soles(p.price)}
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
