import type { ApiProducto } from '../lib/api'
import { Emblema, NombreMarca } from './Logo'
import { Photo } from './ui/Photo'

/**
 * Imagen del producto. Si no hay foto, una etiqueta de botica: marco de latón,
 * categoría, nombre y tamaño. Nada de fotos de relleno.
 */
export function ProductVisual({
  p,
  className = '',
  big = false,
  hover = true,
}: {
  p: ApiProducto
  className?: string
  big?: boolean
  hover?: boolean
}) {
  if (p.foto) {
    return (
      <Photo
        frameClassName={className}
        src={p.foto}
        alt={`${p.nombre}, ${p.tamano}`}
        loading={big ? 'eager' : 'lazy'}
        className={`size-full object-cover ${hover ? 'group-hover:scale-[1.03]' : ''}`}
      />
    )
  }
  return (
    <div
      role="img"
      aria-label={`${p.nombre}, ${p.tamano}`}
      className={`relative flex items-center justify-center overflow-hidden bg-humo-2 p-[7%] ${className}`}
    >
      <div
        className={`flex size-full flex-col items-center justify-center border border-laton/55 text-center outline outline-1 outline-offset-[6px] outline-laton/25 transition-transform duration-700 ease-out-expo ${
          hover ? 'group-hover:scale-[1.02]' : ''
        }`}
      >
        <span className={`font-semibold uppercase tracking-[0.3em] text-laton ${big ? 'text-xs' : 'text-[0.62rem]'}`}>
          {p.categoria}
        </span>
        <span className="mt-4 flex gap-2" aria-hidden>
          <span className="size-1 rotate-45 bg-laton/70" />
          <span className="size-1 rotate-45 bg-laton/70" />
          <span className="size-1 rotate-45 bg-laton/70" />
        </span>
        <span
          className={`mt-4 max-w-[12ch] font-display italic leading-[1.02] text-crema ${
            big ? 'text-[clamp(2.5rem,5vw,4rem)]' : 'text-[clamp(1.15rem,2.6vw,2.2rem)]'
          }`}
        >
          {p.nombre}
        </span>
        <span className={`tabular mt-4 font-mono text-crema/60 ${big ? 'text-base' : 'text-sm'}`}>{p.tamano}</span>
        <span className={`absolute bottom-[9%] flex flex-col items-center gap-1.5 text-roble/50 ${big ? '' : 'max-sm:hidden'}`}>
          <Emblema className={big ? 'h-9 w-auto' : 'h-5 w-auto'} />
          <NombreMarca titulo="Dad Barber" className={big ? 'h-[0.7rem] w-auto' : 'h-[0.45rem] w-auto'} />
        </span>
      </div>
    </div>
  )
}
