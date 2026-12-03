import { ChevronRight, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { soles, type ApiError } from '../../lib/api'
import { CATEGORIAS, panelPost, panelPut, usePanel, usePanelGet, type ProductoPanel } from '../../lib/panel'
import { FOTOS_PRODUCTO } from './fotos'
import { Area, Campo, Entrada, Flechas, Interruptor, PieEdicion, SelectorFoto, aNumero, useEdicion } from './Formulario'
import { Hoja } from './Hoja'
import { Marca, Miniatura } from './Servicios'
import { Cargando, ErrorCarga } from './ui'

/*
 * Productos: lo que se vende en el local y se pide por WhatsApp. Agregar, editar (precio, stock y ficha),
 * ocultar y ordenar. Con stock 0 la web lo muestra como agotado; oculto, no aparece.
 */

type Ficha = {
  nombre: string
  categoria: ProductoPanel['categoria']
  tamano: string
  precio: string
  stock: string
  detalle: string
  foto: string
  activo: boolean
  lema: string
  modoUso: string
  /** Uno por línea */
  beneficios: string
  composicion: string
}

const VACIA: Ficha = {
  nombre: '',
  categoria: 'Cabello',
  tamano: '',
  precio: '',
  stock: '0',
  detalle: '',
  foto: '',
  activo: true,
  lema: '',
  modoUso: '',
  beneficios: '',
  composicion: '',
}

const aFicha = (p: ProductoPanel): Ficha => ({
  nombre: p.nombre,
  categoria: p.categoria,
  tamano: p.tamano,
  precio: String(p.precio),
  stock: String(p.stock),
  detalle: p.detalle,
  foto: p.foto ?? '',
  activo: p.activo,
  lema: p.lema,
  modoUso: p.modoUso,
  beneficios: p.beneficios.join('\n'),
  composicion: p.composicion,
})

type Filtro = 'Todos' | ProductoPanel['categoria']

export default function Productos() {
  const { version, refrescar } = usePanel()
  const datos = usePanelGet<ProductoPanel[]>('/productos', version)
  const [editor, setEditor] = useState<{ p: ProductoPanel | 'nuevo'; abierta: boolean; n: number } | null>(null)
  const [lista, setLista] = useState<ProductoPanel[] | null>(null)
  const [filtro, setFiltro] = useState<Filtro>('Todos')
  const [errorOrden, setErrorOrden] = useState<string | null>(null)
  const [ordenando, setOrdenando] = useState(false)

  useEffect(() => {
    if (datos.datos) setLista(datos.datos)
  }, [datos.datos])

  const abrir = (p: ProductoPanel | 'nuevo') => setEditor((x) => ({ p, abierta: true, n: (x?.n ?? 0) + 1 }))
  const cerrar = useCallback(() => setEditor((x) => x && { ...x, abierta: false }), [])

  const mover = async (i: number, paso: -1 | 1) => {
    if (!lista) return
    const nueva = [...lista]
    ;[nueva[i], nueva[i + paso]] = [nueva[i + paso], nueva[i]]
    const antes = lista
    setLista(nueva)
    setErrorOrden(null)
    setOrdenando(true)
    try {
      await panelPut('/productos/orden', { ids: nueva.map((p) => p.id) })
      refrescar()
    } catch (e) {
      setLista(antes)
      setErrorOrden((e as ApiError).message)
    } finally {
      setOrdenando(false)
    }
  }

  const vistos = lista?.filter((p) => filtro === 'Todos' || p.categoria === filtro) ?? []
  const agotados = lista?.filter((p) => p.activo && p.stock === 0).length ?? 0
  // Ordenar solo con la lista completa a la vista: con un filtro, "subir" no diría a qué altura queda
  const puedeOrdenar = filtro === 'Todos'

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">Productos</h1>
          <p className="mt-2 text-tinta/65">
            {lista ? `${lista.filter((p) => p.activo).length} en la web` : ''}
            {agotados > 0 ? `, ${agotados} agotado${agotados > 1 ? 's' : ''}` : ''}
            {lista ? '. ' : ''}Con stock 0 la web lo muestra como agotado.
          </p>
        </div>
        <button
          type="button"
          onClick={() => abrir('nuevo')}
          className="inline-flex min-h-11 items-center gap-2 bg-tinta px-5 text-sm font-semibold text-crema transition-colors hover:bg-nogal"
        >
          <Plus size={17} aria-hidden />
          Agregar producto
        </button>
      </header>

      <div role="radiogroup" aria-label="Categoría" className="mt-6 flex flex-wrap gap-1.5">
        {(['Todos', ...CATEGORIAS] as Filtro[]).map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={filtro === c}
            onClick={() => setFiltro(c)}
            className={`min-h-9 px-3.5 text-sm font-semibold transition-colors ${
              filtro === c ? 'bg-tinta text-crema' : 'border border-tinta/15 text-tinta/75 hover:border-tinta/50 hover:text-tinta'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <section aria-label="Lista de productos" className="mt-6">
        {datos.estado === 'error' && !lista && <ErrorCarga error={datos.error} reintentar={datos.reintentar} />}
        {datos.estado === 'cargando' && !lista && <Cargando texto="Cargando los productos…" />}
        {errorOrden && (
          <p role="alert" className="mb-4 border border-nogal/30 bg-nogal/5 px-4 py-3 text-sm">
            {errorOrden}
          </p>
        )}
        {lista && vistos.length === 0 && (
          <p className="border-y border-tinta/10 py-12 text-center text-tinta/60">
            {filtro === 'Todos' ? 'Todavía no hay productos. Agrega el primero.' : `No hay productos en ${filtro}.`}
          </p>
        )}
        {vistos.length > 0 && (
          <ol className="border-t border-tinta/10">
            {vistos.map((p) => {
              const i = lista!.indexOf(p)
              return (
                <li key={p.id} className="flex items-center gap-2 border-b border-tinta/10">
                  {puedeOrdenar && (
                    <Flechas
                      nombre={p.nombre}
                      primero={i === 0}
                      ultimo={i === lista!.length - 1}
                      disabled={ordenando}
                      onMover={(paso) => void mover(i, paso)}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => abrir(p)}
                    className="group flex min-w-0 flex-1 items-center gap-4 py-3 pr-2 text-left transition-colors hover:bg-tinta/[0.03]"
                  >
                    <Miniatura foto={p.foto} apagada={!p.activo} />
                    <div className="min-w-0 flex-1">
                      <p className={`truncate font-semibold ${p.activo ? '' : 'text-tinta/50'}`}>{p.nombre}</p>
                      <p className="mt-0.5 text-sm text-tinta/60">
                        {p.categoria} · <span className="tabular font-mono">{p.tamano}</span>
                      </p>
                    </div>
                    <div className="hidden shrink-0 flex-wrap justify-end gap-1.5 sm:flex">
                      {!p.activo && <Marca fuerte>Oculto</Marca>}
                      {p.activo && p.stock === 0 && <Marca>Agotado</Marca>}
                    </div>
                    <div className="tabular shrink-0 whitespace-nowrap text-right font-mono text-sm">
                      <p className="font-semibold">{soles(p.precio)}</p>
                      <p className={p.stock === 0 ? 'font-semibold text-nogal' : 'text-tinta/55'}>{p.stock} en tienda</p>
                    </div>
                    <ChevronRight size={18} className="shrink-0 text-tinta/35 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      {editor && <EditorProducto key={editor.n} producto={editor.p} abierta={editor.abierta} onCerrar={cerrar} />}
    </div>
  )
}

function EditorProducto({
  producto,
  abierta,
  onCerrar,
}: {
  producto: ProductoPanel | 'nuevo'
  abierta: boolean
  onCerrar: () => void
}) {
  const { refrescar } = usePanel()
  const nuevo = producto === 'nuevo'
  const e = useEdicion<Ficha>(
    nuevo ? VACIA : aFicha(producto),
    (f) => {
      const cuerpo = {
        ...f,
        precio: aNumero(f.precio),
        stock: aNumero(f.stock),
        beneficios: f.beneficios.split('\n').map((b) => b.trim()).filter(Boolean),
      }
      return nuevo ? panelPost('/productos', cuerpo) : panelPut(`/productos/${producto.id}`, cuerpo)
    },
    () => {
      refrescar()
      onCerrar()
    },
  )
  const pedirCierre = () => {
    if (e.intentarCerrar()) onCerrar()
  }
  const errorBeneficios = Object.entries(e.errores).find(([k]) => k.startsWith('beneficios'))?.[1]

  return (
    <Hoja
      abierta={abierta}
      titulo={nuevo ? 'Nuevo producto' : producto.nombre}
      subtitulo={nuevo ? 'Aparece en la web al guardarlo.' : `Código interno: ${producto.id}`}
      onCerrar={pedirCierre}
      pie={
        <PieEdicion
          nuevo={nuevo}
          cambiado={e.cambiado}
          guardando={e.guardando}
          error={e.error}
          confirmarSalida={e.confirmarSalida}
          onGuardar={() => void e.guardar()}
          onSeguir={() => e.setConfirmarSalida(false)}
          onDescartar={onCerrar}
          onCerrar={pedirCierre}
        />
      }
    >
      <form
        id="form-edicion"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault()
          void e.guardar()
        }}
      >
        <fieldset className="space-y-5">
          <Campo etiqueta="Nombre" error={e.errores.nombre}>
            {(ids) => <Entrada ids={ids} value={e.f.nombre} maxLength={40} onChange={(x) => e.poner('nombre', x.target.value)} />}
          </Campo>

          <Campo etiqueta="Categoría" error={e.errores.categoria}>
            {(ids) => (
              <div role="radiogroup" aria-labelledby={undefined} aria-describedby={ids.describe} className="flex flex-wrap gap-1.5">
                {CATEGORIAS.map((c, i) => (
                  <button
                    key={c}
                    id={i === 0 ? ids.id : undefined}
                    type="button"
                    role="radio"
                    aria-checked={e.f.categoria === c}
                    onClick={() => e.poner('categoria', c)}
                    className={`min-h-10 px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                      e.f.categoria === c ? 'bg-tinta text-crema' : 'border border-tinta/20 text-tinta/75 hover:border-tinta'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </Campo>

          <div className="grid grid-cols-3 gap-4">
            <Campo etiqueta="Tamaño" error={e.errores.tamano}>
              {(ids) => (
                <Entrada ids={ids} placeholder="100 g" maxLength={16} value={e.f.tamano} onChange={(x) => e.poner('tamano', x.target.value)} />
              )}
            </Campo>
            <Campo etiqueta="Precio (S/)" error={e.errores.precio}>
              {(ids) => (
                <Entrada
                  ids={ids}
                  inputMode="decimal"
                  placeholder="45"
                  value={e.f.precio}
                  onChange={(x) => e.poner('precio', x.target.value)}
                  className="tabular font-mono"
                />
              )}
            </Campo>
            <Campo etiqueta="En tienda" error={e.errores.stock}>
              {(ids) => (
                <Entrada
                  ids={ids}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={e.f.stock}
                  onChange={(x) => e.poner('stock', x.target.value)}
                  className="tabular font-mono"
                />
              )}
            </Campo>
          </div>

          <Campo etiqueta="Descripción corta" ayuda={`Sale en la tarjeta del producto. ${e.f.detalle.length}/120`} error={e.errores.detalle}>
            {(ids) => <Area ids={ids} rows={2} value={e.f.detalle} maxLength={120} onChange={(x) => e.poner('detalle', x.target.value)} />}
          </Campo>

          <div className="border-y border-tinta/10">
            <Interruptor
              titulo="Mostrar en la web"
              texto={e.f.activo ? 'Se ve en Productos y se puede pedir por WhatsApp.' : 'Oculto: no aparece en la web.'}
              activo={e.f.activo}
              onCambio={(v) => e.poner('activo', v)}
            />
          </div>

          <SelectorFoto
            fotos={FOTOS_PRODUCTO}
            valor={e.f.foto}
            onCambio={(v) => e.poner('foto', v)}
            error={e.errores.foto}
            sinFotoTexto="Sin foto, la web muestra una etiqueta con el logo, el nombre y el tamaño."
          />

          <div className="border-t border-tinta/10 pt-6">
            <h3 className="font-display text-xl">Ficha del producto</h3>
            <p className="mt-1 text-sm text-tinta/60">Lo que se lee al abrir el producto en la web. Todo es opcional.</p>
          </div>

          <Campo etiqueta="Frase bajo el nombre" error={e.errores.lema}>
            {(ids) => (
              <Entrada ids={ids} placeholder="Fijación media, acabado mate" maxLength={60} value={e.f.lema} onChange={(x) => e.poner('lema', x.target.value)} />
            )}
          </Campo>
          <Campo etiqueta="Modo de uso" error={e.errores.modoUso}>
            {(ids) => <Area ids={ids} maxLength={300} value={e.f.modoUso} onChange={(x) => e.poner('modoUso', x.target.value)} />}
          </Campo>
          <Campo etiqueta="Beneficios" ayuda="Uno por línea, hasta 5." error={errorBeneficios}>
            {(ids) => (
              <Area
                ids={ids}
                rows={4}
                placeholder={'Fijación media\nSin brillo\nSe retira con agua'}
                value={e.f.beneficios}
                onChange={(x) => e.poner('beneficios', x.target.value)}
              />
            )}
          </Campo>
          <Campo etiqueta="Composición" error={e.errores.composicion}>
            {(ids) => <Area ids={ids} rows={2} maxLength={200} value={e.f.composicion} onChange={(x) => e.poner('composicion', x.target.value)} />}
          </Campo>
        </fieldset>
      </form>
    </Hoja>
  )
}
