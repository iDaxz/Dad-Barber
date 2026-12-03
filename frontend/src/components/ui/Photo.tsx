import { useState, type ImgHTMLAttributes } from 'react'

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  /** Clases del contenedor (tamaño, proporción). */
  frameClassName?: string
  /** Fondo del marco mientras carga. */
  surface?: string
}

/**
 * Imagen con estado de carga: mientras llega, el marco muestra un brillo que
 * recorre la superficie; al cargar, la foto aparece con un leve zoom de salida.
 */
export function Photo({ frameClassName = '', surface = 'bg-humo', className = '', onLoad, ...img }: Props) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className={`relative overflow-hidden ${surface} ${frameClassName}`}>
      {!loaded && <span aria-hidden className="photo-shimmer absolute inset-0" />}
      <img
        loading="lazy"
        decoding="async"
        {...img}
        ref={(el) => {
          // si ya estaba en caché, onLoad puede no dispararse después del montaje
          if (el?.complete && el.naturalWidth > 0 && !loaded) setLoaded(true)
        }}
        onLoad={(e) => {
          setLoaded(true)
          onLoad?.(e)
        }}
        className={`transition-[opacity,scale,filter] duration-[900ms] ease-out-expo motion-reduce:transition-none ${loaded ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'} ${className}`}
      />
    </div>
  )
}
