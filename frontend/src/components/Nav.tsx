import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useIntro } from '../lib/intro-context'
import { Emblema, NombreMarca } from './Logo'
import { MenuMovil } from './MenuMovil'

const LINKS = [
  { to: '/servicios', label: 'Servicios' },
  { to: '/productos', label: 'Productos' },
  { to: '/barberos', label: 'Barberos' },
]

/** Emblema arriba y nombre abajo, como en el logo. Las mismas medidas sirven de hueco invisible durante la intro. */
const EMBLEMA_NAV = 'block h-8 w-auto sm:h-9'
const NOMBRE_NAV = 'block h-[0.6rem] w-auto sm:h-[0.68rem]'
const VUELO = { layout: { duration: 1, ease: [0.65, 0, 0.2, 1] as const } }

/** La marca del menú. Mientras corre la intro queda invisible; al terminar, recibe el logo que vuela desde el centro. */
function Wordmark() {
  const { done } = useIntro()
  // Si llega volando desde la intro (fondo negro), vuela en crema y toma el color del menú al aterrizar
  const [vieneDeIntro] = useState(!done)
  const [aterrizo, setAterrizo] = useState(false)
  useEffect(() => {
    if (!done || !vieneDeIntro) return
    const t = window.setTimeout(() => setAterrizo(true), 1000)
    return () => window.clearTimeout(t)
  }, [done, vieneDeIntro])

  if (!done)
    return (
      <span className="invisible flex flex-col items-center gap-1.5">
        <Emblema className={EMBLEMA_NAV} />
        <NombreMarca className={NOMBRE_NAV} />
      </span>
    )
  const crema = vieneDeIntro && !aterrizo
  return (
    <span className={`flex flex-col items-center gap-1.5 transition-colors duration-700 ${crema ? 'text-crema' : ''}`}>
      <motion.span layoutId="marca-emblema" transition={VUELO} className="block">
        <Emblema className={EMBLEMA_NAV} />
      </motion.span>
      <motion.span layoutId="marca-nombre" transition={VUELO} className="block">
        <NombreMarca className={NOMBRE_NAV} />
      </motion.span>
      <span className="sr-only">Dad Barber, inicio</span>
    </span>
  )
}

export function Nav() {
  const { done } = useIntro()
  // enlaces y botones aparecen cuando el nombre ya aterrizó en el menú
  const chrome = done ? 'opacity-100 delay-[900ms]' : 'pointer-events-none opacity-0'
  const [solid, setSolid] = useState(false)
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const boton = useRef<HTMLButtonElement>(null)

  // Al cambiar de página, el menú se cierra solo
  const [ruta, setRuta] = useState(pathname)
  if (ruta !== pathname) {
    setRuta(pathname)
    setOpen(false)
  }

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !open) return
      setOpen(false)
      boton.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[60] transition-[background-color,border-color,backdrop-filter,color] duration-500 ease-out-expo ${
        solid || open ? 'border-b border-roble/15 bg-ebano/92 text-crema backdrop-blur-md' : 'border-b border-transparent'
      } ${
        // Sobre la página clara de Productos, el menú va en tinta hasta que se vuelve sólido
        !solid && !open && pathname.startsWith('/productos') ? 'text-tinta' : 'text-crema'
      }`}
    >
      <nav className="mx-auto flex h-18 max-w-[90rem] items-center justify-between gap-6 px-4 sm:px-8 lg:px-12" aria-label="Principal">
        <Link
          to="/"
          className="py-1"
          onClick={() => {
            setOpen(false)
            // Ya en el inicio: el logo sube hasta arriba
            if (pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        >
          <Wordmark />
        </Link>

        <ul className={`hidden items-center gap-10 text-[0.95rem] transition-opacity duration-700 md:flex ${chrome}`}>
          {LINKS.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                className={({ isActive }) =>
                  `relative py-2 opacity-80 transition-opacity hover:opacity-100 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-roble after:transition-transform after:duration-300 hover:after:scale-x-100 ${
                    isActive ? 'opacity-100 after:scale-x-100' : ''
                  }`
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className={`flex items-center gap-2 transition-opacity duration-700 ${chrome}`}>
          <Link
            to="/reservar"
            className="hidden min-h-11 items-center bg-roble px-5 text-[0.95rem] font-semibold text-tinta transition-[background-color,transform] duration-200 hover:bg-roble-2 active:translate-y-px sm:inline-flex"
          >
            Reservar cita
          </Link>
          <button
            ref={boton}
            type="button"
            className="relative inline-flex size-11 items-center justify-center md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((v) => !v)}
          >
            {/* Dos líneas que se cruzan en una X */}
            <span aria-hidden className="relative block h-3 w-6">
              <span
                className={`absolute left-0 top-0 h-[1.5px] w-full bg-current transition-[translate,rotate] duration-300 ease-out-expo ${
                  open ? 'translate-y-[5.25px] rotate-45' : ''
                }`}
              />
              <span
                className={`absolute left-0 top-[10.5px] h-[1.5px] bg-current transition-[translate,rotate,width] duration-300 ease-out-expo ${
                  open ? 'w-full -translate-y-[5.25px] -rotate-45' : 'w-2/3'
                }`}
              />
            </span>
          </button>
        </div>
      </nav>

      <MenuMovil
        open={open}
        onClose={() => setOpen(false)}
      />
    </header>
  )
}
