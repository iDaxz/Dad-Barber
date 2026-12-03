import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

/** Barra fija en el celular con la acción principal; se oculta mientras el hero está a la vista. */
export function PhoneBar({ watchId = 'inicio' }: { watchId?: string }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const el = document.getElementById(watchId)
    if (!el) {
      // sin hero que vigilar, la barra se muestra en el siguiente cuadro
      const r = requestAnimationFrame(() => setShow(true))
      return () => cancelAnimationFrame(r)
    }
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [watchId])

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-roble/20 bg-ebano/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md transition-transform duration-300 ease-out-expo md:hidden ${
        show ? 'translate-y-0' : 'translate-y-full'
      }`}
      aria-hidden={!show}
    >
      <Link
        to="/reservar"
        tabIndex={show ? 0 : -1}
        className="flex min-h-12 items-center justify-center bg-roble font-semibold text-tinta active:bg-roble-2"
      >
        Reservar cita
      </Link>
    </div>
  )
}
