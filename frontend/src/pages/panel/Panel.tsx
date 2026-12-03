import {
  BookUser,
  CalendarDays,
  CalendarRange,
  ChartColumn,
  ChevronRight,
  Ellipsis,
  ExternalLink,
  LogOut,
  Package,
  Scissors,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  PANEL_BASE,
  PanelContext,
  alVencerSesion,
  panelGet,
  panelPost,
  type Aviso,
  type Bandeja,
  type PanelCtx,
  type PedidoPanel,
  type Sesion,
} from '../../lib/panel'
import { Emblema, NombreMarca } from '../../components/Logo'
import Agenda from './Agenda'
import BarberoEditor from './BarberoEditor'
import Clientes from './Clientes'
import Barberos from './Barberos'
import { AvisoFlotante, Campana } from './Avisos'
import { DetalleCita } from './DetalleCita'
import Entrar from './Entrar'
import { Hoja } from './Hoja'
import Hoy from './Hoy'
import Pedidos from './Pedidos'
import Resumen from './Resumen'
import Productos from './Productos'
import Servicios from './Servicios'
import { Cargando } from './ui'

/*
 * Panel de administración (Etapa 6): Hoy y Agenda, con avisos de citas y pedidos nuevos en vivo; Pedidos; Clientes;
 * Barberos, Servicios y Productos editables. Sin sesión muestra la entrada. Es solo para el dueño (cuenta ADMIN).
 */

/** Lo del día a día: en el celular van como pestañas. */
const DIARIO = [
  { to: '/panel', end: true, label: 'Hoy', Icono: CalendarDays },
  { to: '/panel/agenda', end: false, label: 'Agenda', Icono: CalendarRange },
  { to: '/panel/pedidos', end: false, label: 'Pedidos', Icono: ShoppingBag },
  { to: '/panel/clientes', end: false, label: 'Clientes', Icono: BookUser },
]
/** Lo que se mira o se edita de vez en cuando: en el celular, dentro de "Más". */
const AJUSTES = [
  { to: '/panel/resumen', end: false, label: 'Resumen', Icono: ChartColumn, nota: 'Cómo va la barbería' },
  { to: '/panel/barberos', end: false, label: 'Barberos', Icono: Users, nota: 'Fichas, días y fotos' },
  { to: '/panel/servicios', end: false, label: 'Servicios', Icono: Scissors, nota: 'Precios, tiempos y la carta' },
  { to: '/panel/productos', end: false, label: 'Productos', Icono: Package, nota: 'Precios, stock y fotos' },
]
const SECCIONES = [...DIARIO, ...AJUSTES]

/** Número pequeño junto a Pedidos: los que esperan respuesta. */
function Insignia({ n }: { n: number }) {
  if (!n) return null
  return (
    <span className="tabular grid min-w-5 place-items-center bg-roble px-1 font-mono text-[0.68rem] font-bold leading-5 text-tinta">
      {n > 9 ? '9+' : n}
      <span className="sr-only"> por atender</span>
    </span>
  )
}

export default function Panel() {
  // undefined = comprobando; null = sin sesión
  const [sesion, setSesion] = useState<Sesion | null | undefined>(undefined)

  useEffect(() => {
    panelGet<Sesion>('/sesion')
      .then((s) => setSesion(s))
      .catch(() => setSesion(null))
    return alVencerSesion(() => setSesion(null))
  }, [])

  useEffect(() => {
    document.title = 'Panel · Dad Barber'
  }, [])

  if (sesion === undefined) {
    return (
      <div className="grid min-h-dvh place-items-center bg-crema">
        <Cargando texto="Abriendo el panel…" />
      </div>
    )
  }
  if (sesion === null) return <Entrar onEntrar={setSesion} />
  return <Interior sesion={sesion} onSalir={() => setSesion(null)} />
}

function Interior({ sesion, onSalir }: { sesion: Sesion; onSalir: () => void }) {
  const navigate = useNavigate()
  const [version, setVersion] = useState(0)
  const [bandeja, setBandeja] = useState<Bandeja | null>(null)
  const [flotante, setFlotante] = useState<Aviso | null>(null)
  const [detalle, setDetalle] = useState<{ codigo: string; fecha: string } | null>(null)
  const [porAtender, setPorAtender] = useState(0)
  const [mas, setMas] = useState(false)
  const { pathname } = useLocation()
  const enAjustes = AJUSTES.some((a) => pathname.startsWith(a.to))

  const refrescar = useCallback(() => setVersion((v) => v + 1), [])
  const salir = useCallback(() => {
    void panelPost('/salir').catch(() => {})
    onSalir()
    navigate('/panel', { replace: true })
  }, [onSalir, navigate])

  // Bandeja de avisos: al entrar y cada vez que cambia algo
  useEffect(() => {
    const ctrl = new AbortController()
    panelGet<Bandeja>('/avisos', ctrl.signal)
      .then((b) => b && setBandeja(b))
      .catch(() => {})
    return () => ctrl.abort()
  }, [version])

  // Pedidos que esperan respuesta (la insignia del menú)
  useEffect(() => {
    const ctrl = new AbortController()
    panelGet<PedidoPanel[]>('/pedidos', ctrl.signal)
      .then((l) => setPorAtender((l ?? []).filter((p) => p.estado === 'NUEVO').length))
      .catch(() => {})
    return () => ctrl.abort()
  }, [version])

  // Cerrar "Más" al cambiar de página
  useEffect(() => {
    setMas(false)
  }, [pathname])

  // Avisos en vivo: cada cita o pedido nuevo llega por aquí al momento
  useEffect(() => {
    const canal = new EventSource(`${PANEL_BASE}/avisos/vivo`, { withCredentials: true })
    canal.addEventListener('aviso', (e) => {
      try {
        setFlotante(JSON.parse((e as MessageEvent<string>).data) as Aviso)
        setVersion((v) => v + 1)
      } catch {
        /* evento mal formado: se ignora */
      }
    })
    return () => canal.close()
  }, [])

  // El número de avisos sin leer también en la pestaña del navegador
  useEffect(() => {
    const n = bandeja?.sinLeer ?? 0
    document.title = n ? `(${n}) Panel · Dad Barber` : 'Panel · Dad Barber'
  }, [bandeja])

  const ctx = useMemo<PanelCtx>(
    () => ({ sesion, salir, version, refrescar, abrirCita: (codigo, fecha) => fecha && setDetalle({ codigo, fecha }) }),
    [sesion, salir, version, refrescar],
  )
  const cerrarFlotante = useCallback(() => setFlotante(null), [])
  const cerrarDetalle = useCallback(() => setDetalle(null), [])
  const leidos = () => setBandeja((b) => b && { sinLeer: 0, avisos: b.avisos.map((a) => ({ ...a, leido: true })) })

  return (
    <PanelContext.Provider value={ctx}>
      <div className="min-h-dvh bg-crema text-tinta md:grid md:grid-cols-[15rem_1fr]">
        {/* Menú lateral (escritorio) */}
        <aside className="sticky top-0 hidden h-dvh flex-col bg-ebano text-crema md:flex">
          <Link to="/panel" aria-label="Dad Barber, ir a Hoy" className="flex flex-col items-center px-6 pb-8 pt-8">
            <Emblema className="h-14 w-auto" />
            <NombreMarca className="mt-2.5 h-[0.8rem] w-auto" />
            <span className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-laton">Panel</span>
          </Link>
          <nav aria-label="Panel" className="flex-1 px-3">
            <ul className="space-y-1">
              {SECCIONES.map(({ to, end, label, Icono }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-3 px-3 text-[0.95rem] transition-colors ${
                        isActive ? 'bg-crema/10 font-semibold text-crema' : 'text-crema/65 hover:bg-crema/5 hover:text-crema'
                      }`
                    }
                  >
                    <Icono size={18} strokeWidth={1.75} aria-hidden />
                    <span className="flex-1">{label}</span>
                    {to === '/panel/pedidos' && <Insignia n={porAtender} />}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-crema/10 px-6 py-5 text-sm">
            <p className="font-semibold">{sesion.nombre}</p>
            <p className="truncate text-crema/55">{sesion.correo}</p>
            <div className="mt-4 flex flex-col items-start gap-2">
              <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-crema/70 hover:text-crema">
                <ExternalLink size={15} aria-hidden />
                Ver la web
              </a>
              <button type="button" onClick={salir} className="inline-flex items-center gap-2 text-crema/70 hover:text-crema">
                <LogOut size={15} aria-hidden />
                Salir
              </button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 pb-24 md:pb-0">
          {/* Barra superior */}
          <div className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 bg-ebano px-4 text-crema md:bg-crema/90 md:px-10 md:text-tinta md:backdrop-blur">
            <Link to="/panel" aria-label="Dad Barber, ir a Hoy" className="flex flex-col items-center gap-1 md:hidden">
              <Emblema className="h-7 w-auto" />
              <NombreMarca className="h-[0.55rem] w-auto" />
            </Link>
            <span className="hidden md:block" />
            <div className="flex items-center gap-1">
              <div className="md:hidden">
                <Campana bandeja={bandeja} onLeidos={leidos} oscuro />
              </div>
              <div className="hidden md:block">
                <Campana bandeja={bandeja} onLeidos={leidos} />
              </div>
              <button type="button" onClick={salir} aria-label="Salir del panel" className="grid size-11 place-items-center text-crema hover:bg-crema/10 md:hidden">
                <LogOut size={19} aria-hidden />
              </button>
            </div>
          </div>

          <main className="mx-auto max-w-[80rem] px-4 pb-16 pt-6 md:px-10 md:pt-4">
            <Routes>
              <Route index element={<Hoy />} />
              <Route path="agenda" element={<Agenda />} />
              <Route path="pedidos" element={<Pedidos />} />
              <Route path="clientes" element={<Clientes />} />
              <Route path="resumen" element={<Resumen />} />
              <Route path="clientes/:celular" element={<Clientes />} />
              <Route path="barberos" element={<Barberos />} />
              <Route path="barberos/:id" element={<BarberoEditor />} />
              <Route path="servicios" element={<Servicios />} />
              <Route path="productos" element={<Productos />} />
              <Route path="*" element={<Hoy />} />
            </Routes>
          </main>
        </div>

        {/* Pestañas abajo (celular): lo diario y "Más" */}
        <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-crema/10 bg-ebano pb-[env(safe-area-inset-bottom)] md:hidden">
          {DIARIO.map(({ to, end, label, Icono }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex min-h-14 flex-col items-center justify-center gap-1 text-xs ${isActive ? 'font-semibold text-roble' : 'text-crema/60'}`
              }
            >
              <Icono size={19} strokeWidth={1.75} aria-hidden />
              {label}
              {to === '/panel/pedidos' && porAtender > 0 && (
                <span className="absolute left-1/2 top-1.5 ml-1.5">
                  <Insignia n={porAtender} />
                </span>
              )}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMas(true)}
            aria-haspopup="dialog"
            className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs ${enAjustes ? 'font-semibold text-roble' : 'text-crema/60'}`}
          >
            <Ellipsis size={19} strokeWidth={1.75} aria-hidden />
            Más
          </button>
        </nav>
      </div>

      <Hoja abierta={mas} titulo="Más" onCerrar={() => setMas(false)}>
        <ul className="-mx-2">
          {AJUSTES.map(({ to, label, Icono, nota }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex min-h-16 items-center gap-4 px-2 transition-colors hover:bg-tinta/[0.04] ${isActive ? 'bg-tinta/[0.06]' : ''}`
                }
              >
                <Icono size={20} strokeWidth={1.75} className="text-tinta/70" aria-hidden />
                <span className="flex-1">
                  <span className="block font-semibold">{label}</span>
                  <span className="block text-sm text-tinta/55">{nota}</span>
                </span>
                <ChevronRight size={17} className="text-tinta/30" aria-hidden />
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-6 border-t border-tinta/10 pt-5 text-sm">
          <p className="font-semibold">{sesion.nombre}</p>
          <p className="truncate text-tinta/55">{sesion.correo}</p>
          <a href="/" target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-tinta/75 hover:text-tinta">
            <ExternalLink size={15} aria-hidden />
            Ver la web
          </a>
        </div>
      </Hoja>
      <DetalleCita codigo={detalle?.codigo ?? null} fecha={detalle?.fecha ?? null} onCerrar={cerrarDetalle} />
      <AvisoFlotante aviso={flotante} onCerrar={cerrarFlotante} />
    </PanelContext.Provider>
  )
}
