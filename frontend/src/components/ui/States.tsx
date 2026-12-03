import { RotateCw } from 'lucide-react'
import type { ApiError } from '../../lib/api'

/** Bloque gris con el mismo brillo de carga que las fotos. */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`relative block overflow-hidden ${className.includes('bg-') ? '' : 'bg-humo-2/70'} ${className}`}>
      <span className="photo-shimmer absolute inset-0" />
    </span>
  )
}

/** Mensaje de error de la API con botón para reintentar. */
export function LoadError({ error, retry, tone = 'dark' }: { error: ApiError; retry: () => void; tone?: 'dark' | 'light' }) {
  const light = tone === 'light'
  return (
    <div
      role="alert"
      className={`flex flex-col items-start gap-5 border p-6 sm:flex-row sm:items-center sm:justify-between ${
        light ? 'border-tinta/15 text-tinta' : 'border-laton/30 text-crema'
      }`}
    >
      <p className="max-w-[52ch] text-lg leading-relaxed">{error.message}</p>
      <button
        type="button"
        onClick={retry}
        className={`inline-flex min-h-11 shrink-0 items-center gap-2 border px-5 font-semibold transition-colors ${
          light ? 'border-tinta hover:bg-tinta hover:text-crema' : 'border-roble/60 hover:border-roble hover:bg-roble hover:text-tinta'
        }`}
      >
        <RotateCw size={16} strokeWidth={1.75} aria-hidden />
        Reintentar
      </button>
    </div>
  )
}
