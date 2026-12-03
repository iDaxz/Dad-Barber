import { ArrowLeft, ArrowRight, Check, LoaderCircle, Minus, Plus } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BarraCategorias } from '../components/BarraCategorias'
import { ProductVisual } from '../components/ProductVisual'
import { Reveal } from '../components/ui/Reveal'
import { LoadError, Skeleton } from '../components/ui/States'
import { waLink } from '../data/shop'
import { soles, useApi, type ApiError, type ApiProducto } from '../lib/api'
import { crearPedido, guardarMisDatos, mensajeAgotado, mensajePedido, misDatos, type PedidoHecho } from '../lib/pedido'
import Pending from './Pending'

/** Cantidad máxima por pedido: el stock, con tope de 10. */
const TOPE = 10

function Flecha({ to, dir, nombre }: { to: string; dir: 'prev' | 'next'; nombre: string }) {
  const Icon = dir === 'prev' ? ArrowLeft : ArrowRight
  return (
    <Link
      to={to}
      aria-label={`${dir === 'prev' ? 'Producto anterior' : 'Producto siguiente'}: ${nombre}`}
      className={`absolute top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-tinta/35 bg-crema/80 text-tinta backdrop-blur-sm transition-colors hover:border-tinta hover:bg-tinta hover:text-crema ${
        dir === 'prev' ? 'left-0 sm:-left-6' : 'right-0 sm:-right-6'
      }`}
    >
      <Icon size={20} strokeWidth={1.5} aria-hidden />
    </Link>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="border-t border-tinta/20 py-5">
      <h2 className="text-[0.72rem] font-bold uppercase tracking-[0.18em]">{titulo}</h2>
      <div className="mt-2 text-[0.98rem] leading-relaxed text-tinta/70">{children}</div>
    </div>
  )
}

const MSG = {
  nombre: 'Escribe tu nombre para saber a quién entregarlo.',
  celular: 'Escribe un celular de 9 dígitos que empiece en 9.',
}

const inputCls = (error?: string) =>
  `block min-h-12 w-full border bg-white/55 px-4 text-base text-tinta placeholder:text-tinta/35 transition-colors focus:border-tinta focus:bg-white focus:outline-none ${
    error ? 'border-nogal' : 'border-tinta/25 hover:border-tinta/50'
  }`

/**
 * Pedir: nombre y celular → el pedido se guarda con su código (llega al panel del local) →
 * el cliente lo manda por WhatsApp para coordinar pago y recojo. WhatsApp se abre con un toque
 * aparte: abrirlo solo después de esperar al servidor lo bloquean muchos navegadores.
 */
function Pedir({ p, n, hecho, onHecho }: { p: ApiProducto; n: number; hecho: PedidoHecho | null; onHecho: (h: PedidoHecho | null) => void }) {
  const [datos, setDatos] = useState(misDatos)
  const [errores, setErrores] = useState<{ nombre?: string; celular?: string }>({})
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const err: typeof errores = {}
    if (datos.nombre.trim().length < 2) err.nombre = MSG.nombre
    if (!/^9\d{8}$/.test(datos.celular)) err.celular = MSG.celular
    setErrores(err)
    setError(null)
    if (err.nombre || err.celular) {
      document.getElementById(err.nombre ? 'pedido-nombre' : 'pedido-celular')?.focus()
      return
    }
    setEnviando(true)
    try {
      const h = await crearPedido(p.id, n, datos.nombre, datos.celular)
      guardarMisDatos(datos.nombre, datos.celular)
      onHecho(h)
    } catch (x) {
      const a = x as ApiError
      setErrores({ nombre: a.campos?.nombre, celular: a.campos?.celular })
      setError(a.campos?.cantidad ?? a.message)
    } finally {
      setEnviando(false)
    }
  }

  if (hecho) {
    return (
      <div className="mt-6 border border-tinta/20 bg-crema-2/60 p-5" role="status">
        <p className="flex items-center gap-2 font-semibold">
          <Check size={18} strokeWidth={2.5} className="text-nogal" aria-hidden />
          Pedido <span className="tabular font-mono">{hecho.codigo}</span> guardado
        </p>
        <p className="mt-2 text-[0.98rem] leading-relaxed text-tinta/70">
          {hecho.producto} × {hecho.cantidad}, <span className="tabular font-mono">{soles(hecho.total)}</span>. Último paso:
          mándanos el pedido por WhatsApp y coordinamos el pago y el recojo.
        </p>
        <a
          href={waLink(mensajePedido(hecho))}
          target="_blank"
          rel="noreferrer"
          className="mt-5 flex min-h-14 items-center justify-center bg-ebano px-6 text-[0.85rem] font-bold uppercase tracking-[0.16em] text-crema transition-colors hover:bg-nogal"
        >
          Enviar por WhatsApp
        </a>
        <button
          type="button"
          onClick={() => onHecho(null)}
          className="mt-3 min-h-11 text-sm font-semibold underline decoration-roble decoration-2 underline-offset-4"
        >
          Hacer otro pedido
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={(e) => void enviar(e)} noValidate className="mt-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="pedido-nombre" className="text-sm font-semibold">
            Tu nombre
          </label>
          <input
            id="pedido-nombre"
            autoComplete="name"
            autoCapitalize="words"
            maxLength={80}
            value={datos.nombre}
            onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
            aria-invalid={!!errores.nombre}
            aria-describedby={errores.nombre ? 'pedido-nombre-error' : undefined}
            className={`mt-1.5 ${inputCls(errores.nombre)}`}
          />
          {errores.nombre && (
            <p id="pedido-nombre-error" className="mt-1.5 text-sm text-nogal">
              {errores.nombre}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="pedido-celular" className="text-sm font-semibold">
            Celular
          </label>
          <div className="mt-1.5 flex">
            <span className="tabular grid min-h-12 place-items-center border border-r-0 border-tinta/25 bg-tinta/[0.04] px-3 font-mono text-tinta/55">+51</span>
            <input
              id="pedido-celular"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="9XX XXX XXX"
              value={datos.celular}
              onChange={(e) => setDatos((d) => ({ ...d, celular: e.target.value.replace(/\D/g, '').slice(0, 9) }))}
              aria-invalid={!!errores.celular}
              aria-describedby={errores.celular ? 'pedido-celular-error' : undefined}
              className={`tabular font-mono ${inputCls(errores.celular)}`}
            />
          </div>
          {errores.celular && (
            <p id="pedido-celular-error" className="mt-1.5 text-sm text-nogal">
              {errores.celular}
            </p>
          )}
        </div>
      </div>
      <button
        type="submit"
        disabled={enviando}
        className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 bg-ebano px-6 text-[0.85rem] font-bold uppercase tracking-[0.16em] text-crema transition-colors hover:bg-nogal disabled:cursor-wait disabled:opacity-70"
      >
        {enviando && <LoaderCircle size={17} className="animate-spin" aria-hidden />}
        Pedir por WhatsApp
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-nogal">
          {error}
        </p>
      )}
      <p className="tabular mt-3 text-sm text-tinta/60" aria-live="polite">
        Subtotal: <span className="font-mono font-semibold text-tinta">{soles(p.precio * n)}</span>
      </p>
    </form>
  )
}

function Ficha({ p, todos }: { p: ApiProducto; todos: ApiProducto[] }) {
  const max = Math.max(1, Math.min(p.stock, TOPE))
  const [n, setN] = useState(1)
  const [hecho, setHecho] = useState<PedidoHecho | null>(null)

  const idx = todos.findIndex((o) => o.id === p.id)
  const prev = idx >= 0 ? todos[(idx - 1 + todos.length) % todos.length] : null
  const next = idx >= 0 ? todos[(idx + 1) % todos.length] : null
  const relacionados = [
    ...todos.filter((o) => o.id !== p.id && o.categoria === p.categoria),
    ...todos.filter((o) => o.id !== p.id && o.categoria !== p.categoria),
  ].slice(0, 3)

  return (
    <>
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Imagen con flechas al producto anterior y siguiente */}
        <div className="lg:col-span-7">
          <div className="relative mx-auto max-w-[34rem] px-8 sm:px-0">
            <Reveal key={p.id} y={16}>
              <ProductVisual p={p} big hover={false} className="aspect-[4/5]" />
            </Reveal>
            {prev && <Flecha to={`/productos/${prev.id}`} dir="prev" nombre={prev.nombre} />}
            {next && <Flecha to={`/productos/${next.id}`} dir="next" nombre={next.nombre} />}
          </div>
          {idx >= 0 && (
            <p className="tabular mt-5 text-center font-mono text-sm text-tinta/50">
              {idx + 1} / {todos.length}
            </p>
          )}
        </div>

        {/* Información */}
        <Reveal key={`${p.id}-info`} delay={0.08} className="lg:col-span-5 lg:pt-6">
          <p className="text-[0.75rem] font-bold uppercase tracking-[0.2em]">Dad Barber · {p.categoria}</p>
          <h1 className="mt-3 font-display text-[clamp(2.4rem,4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.015em]">
            {p.nombre}
          </h1>
          <p className="mt-4 text-xl leading-snug text-tinta/65">{p.lema}</p>

          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
            <p className="tabular font-mono text-2xl font-semibold" data-assumed>
              {soles(p.precio)}
            </p>
            {p.disponible && (
              <div className="flex items-center" role="group" aria-label="Cantidad">
                <button
                  type="button"
                  onClick={() => setN((v) => Math.max(1, v - 1))}
                  disabled={n <= 1 || !!hecho}
                  aria-label="Quitar uno"
                  className="grid size-11 place-items-center bg-crema-2 transition-colors hover:bg-tinta hover:text-crema disabled:opacity-40 disabled:hover:bg-crema-2 disabled:hover:text-tinta"
                >
                  <Minus size={16} strokeWidth={1.75} aria-hidden />
                </button>
                <output className="tabular grid h-11 w-12 place-items-center font-mono text-lg" aria-live="polite">
                  {n}
                </output>
                <button
                  type="button"
                  onClick={() => setN((v) => Math.min(max, v + 1))}
                  disabled={n >= max || !!hecho}
                  aria-label="Agregar uno"
                  className="grid size-11 place-items-center bg-crema-2 transition-colors hover:bg-tinta hover:text-crema disabled:opacity-40 disabled:hover:bg-crema-2 disabled:hover:text-tinta"
                >
                  <Plus size={16} strokeWidth={1.75} aria-hidden />
                </button>
              </div>
            )}
          </div>

          {p.disponible ? (
            <Pedir p={p} n={n} hecho={hecho} onHecho={setHecho} />
          ) : (
            <>
              <p className="mt-6 font-display text-2xl">Agotado por ahora</p>
              <a
                href={waLink(mensajeAgotado(p))}
                target="_blank"
                rel="noreferrer"
                className="mt-4 flex min-h-14 items-center justify-center border border-tinta px-6 text-[0.85rem] font-bold uppercase tracking-[0.16em] transition-colors hover:bg-tinta hover:text-crema"
              >
                Preguntar por WhatsApp
              </a>
            </>
          )}

          <p className="mt-8 text-[1.02rem] leading-relaxed">
            {p.detalle} <strong className="font-semibold">{p.tamano}.</strong>
          </p>
          <p className="mt-4 text-sm italic leading-relaxed text-tinta/60">
            Coordinamos el pago y el recojo por WhatsApp. Lo recoges en la barbería, en Barranco.
          </p>

          <div className="mt-8 border-b border-tinta/20">
            {p.beneficios.length > 0 && <Bloque titulo="Beneficios">{p.beneficios.join(', ')}</Bloque>}
            {p.modoUso && <Bloque titulo="Modo de uso">{p.modoUso}</Bloque>}
            {p.composicion && (
              <Bloque titulo={p.categoria === 'Accesorios' ? 'Material' : 'Composición'}>{p.composicion}</Bloque>
            )}
          </div>
        </Reveal>
      </div>

      {relacionados.length > 0 && (
        <section className="mt-28 border-t border-tinta/15 pt-14" aria-labelledby="otros-title">
          <h2 id="otros-title" className="text-center font-display text-[clamp(1.75rem,2.8vw,2.4rem)] font-medium">
            También te puede servir
          </h2>
          <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:gap-x-10">
            {relacionados.map((o, i) => (
              <Reveal as="li" key={o.id} delay={i * 0.07} y={18}>
                <Link to={`/productos/${o.id}`} className="group block text-center">
                  <ProductVisual p={o} className="aspect-square" />
                  <p className="mt-4 font-display text-xl font-bold group-hover:text-nogal">{o.nombre}</p>
                  <p className="tabular mt-1 font-mono text-tinta/70">{soles(o.precio)}</p>
                </Link>
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

export default function ProductoDetalle() {
  const { id = '' } = useParams()
  const producto = useApi<ApiProducto>(`/productos/${encodeURIComponent(id)}`)
  const todos = useApi<ApiProducto[]>('/productos')

  if (producto.status === 'error' && producto.error.status === 404) {
    return <Pending title="Este producto no existe" text="Puede que ya no lo vendamos. Revisa el catálogo completo." />
  }

  return (
    <div className="min-h-[100svh] bg-crema pt-18 text-tinta">
      <BarraCategorias activa={producto.status === 'ready' ? producto.data.categoria : null} />

      <div className="mx-auto max-w-[90rem] px-4 pb-24 pt-8 sm:px-8 sm:pb-32 lg:px-12">
        <nav aria-label="Ruta" className="mb-10 text-[0.8rem] text-tinta/60">
          <Link to="/" className="hover:text-tinta hover:underline">
            Inicio
          </Link>
          <span className="mx-2" aria-hidden>
            /
          </span>
          <Link to="/productos" className="hover:text-tinta hover:underline">
            Productos
          </Link>
          {producto.status === 'ready' && (
            <>
              <span className="mx-2" aria-hidden>
                /
              </span>
              <Link to={`/productos?categoria=${producto.data.categoria}`} className="hover:text-tinta hover:underline">
                {producto.data.categoria}
              </Link>
              <span className="mx-2" aria-hidden>
                /
              </span>
              <span aria-current="page">{producto.data.nombre}</span>
            </>
          )}
        </nav>

        {producto.status === 'loading' && (
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-10" aria-busy="true" aria-label="Cargando producto">
            <Skeleton className="mx-auto aspect-[4/5] w-full max-w-[34rem] bg-crema-2 lg:col-span-7" />
            <div className="lg:col-span-5 lg:pt-6">
              <Skeleton className="h-4 w-40 bg-crema-2" />
              <Skeleton className="mt-5 h-14 w-3/4 bg-crema-2" />
              <Skeleton className="mt-5 h-6 w-2/3 bg-crema-2" />
              <Skeleton className="mt-9 h-14 w-full bg-crema-2" />
            </div>
          </div>
        )}
        {producto.status === 'error' && <LoadError error={producto.error} retry={producto.retry} tone="light" />}
        {producto.status === 'ready' && (
          <Ficha key={producto.data.id} p={producto.data} todos={todos.status === 'ready' ? todos.data : []} />
        )}
      </div>
    </div>
  )
}
