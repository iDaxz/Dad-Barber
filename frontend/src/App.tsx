import { lazy, Suspense, useEffect } from 'react'
import { Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Footer } from './components/Footer'
import { Nav } from './components/Nav'
import Home from './pages/Home'
import Pending from './pages/Pending'
// Páginas interiores bajo demanda: Inicio carga primero y liviano
const Servicios = lazy(() => import('./pages/Servicios'))
const Productos = lazy(() => import('./pages/Productos'))
const ProductoDetalle = lazy(() => import('./pages/ProductoDetalle'))
const Barberos = lazy(() => import('./pages/Barberos'))
const Reservar = lazy(() => import('./pages/Reservar'))
// El panel va aparte: sin intro, sin menú público y en su propio paquete
const Panel = lazy(() => import('./pages/panel/Panel'))
import { IntroProvider } from './lib/intro'

function Layout() {
  const { pathname } = useLocation()
  // Con llaves: en Chromium reciente scrollTo devuelve una promesa, y si el efecto la
  // devuelve React la toma como limpieza y falla al cambiar de página.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a
        href="#contenido"
        className="fixed left-4 top-3 z-50 -translate-y-20 bg-roble px-4 py-3 font-semibold text-tinta focus:translate-y-0"
      >
        Saltar al contenido
      </a>
      <Nav />
      <main id="contenido">
        <Suspense fallback={<div className="min-h-[100svh]" aria-busy="true" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <Routes>
      <Route
        path="panel/*"
        element={
          <Suspense fallback={<div className="min-h-dvh bg-crema" aria-busy="true" />}>
            <Panel />
          </Suspense>
        }
      />
      <Route path="*" element={<Publica />} />
    </Routes>
  )
}

function Publica() {
  return (
    <IntroProvider>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="servicios" element={<Servicios />} />
        <Route path="productos" element={<Productos />} />
        <Route path="productos/:id" element={<ProductoDetalle />} />
        <Route path="reservar" element={<Reservar />} />
        <Route path="barberos" element={<Barberos />} />
        <Route path="*" element={<Pending title="Esta página no existe" text="Ni el maestro la encontró." />} />
      </Route>
    </Routes>
    </IntroProvider>
  )
}
