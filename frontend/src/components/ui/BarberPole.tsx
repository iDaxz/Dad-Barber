import { useId } from 'react'

/**
 * Poste de barbero con las franjas subiendo (animación .pole-stripes en index.css).
 * Los id del SVG llevan useId para poder mostrar varios postes a la vez (carta e inicio, menú).
 */
export function BarberPole({ className = 'h-full w-auto' }: { className?: string }) {
  const uid = useId().replace(/:/g, '')
  const glass = `pole-glass-${uid}`
  const shade = `pole-shade-${uid}`
  const metal = `pole-metal-${uid}`
  const bands = Array.from({ length: 16 }, (_, i) => i)
  return (
    <svg viewBox="0 0 120 420" className={className} aria-hidden>
      <defs>
        <clipPath id={glass}>
          <rect x="30" y="78" width="60" height="264" rx="6" />
        </clipPath>
        <linearGradient id={shade} x1="0" x2="1">
          <stop offset="0" stopColor="#1e1a16" stopOpacity="0.55" />
          <stop offset="0.28" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#1e1a16" stopOpacity="0.2" />
          <stop offset="1" stopColor="#1e1a16" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={metal} x1="0" x2="1">
          <stop offset="0" stopColor="#4a2f1d" />
          <stop offset="0.3" stopColor="#dcbd96" />
          <stop offset="0.55" stopColor="#b08a4a" />
          <stop offset="1" stopColor="#4a2f1d" />
        </linearGradient>
      </defs>

      {/* Remate superior */}
      <path d="M36 62a24 24 0 0 1 48 0z" fill={`url(#${metal})`} />
      <circle cx="60" cy="34" r="6" fill={`url(#${metal})`} />
      <rect x="22" y="62" width="76" height="16" rx="3" fill="#1e1a16" />
      <rect x="22" y="64" width="76" height="4" fill={`url(#${metal})`} opacity="0.7" />

      {/* Cristal con franjas */}
      <g clipPath={`url(#${glass})`}>
        <rect x="30" y="78" width="60" height="264" fill="#f1e8da" />
        <g transform="rotate(-32 60 210)">
          <g className="pole-stripes">
            {bands.map((i) => (
              <rect key={i} x="-80" y={-160 + i * 44} width="280" height="18" fill={i % 2 ? '#c9a57b' : '#5a3a24'} />
            ))}
          </g>
        </g>
        <rect x="30" y="78" width="60" height="264" fill={`url(#${shade})`} />
      </g>
      <rect x="30" y="78" width="60" height="264" rx="6" fill="none" stroke="#1e1a16" strokeOpacity="0.5" strokeWidth="1.5" />

      {/* Remate inferior */}
      <rect x="22" y="342" width="76" height="16" rx="3" fill="#1e1a16" />
      <rect x="22" y="352" width="76" height="4" fill={`url(#${metal})`} opacity="0.7" />
      <path d="M36 358h48l-6 22H42z" fill={`url(#${metal})`} />
      <circle cx="60" cy="390" r="6" fill={`url(#${metal})`} />
    </svg>
  )
}
