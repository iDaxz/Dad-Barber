import { ChevronRight, ImageOff, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { soles, type ApiError } from '../../lib/api'
import { panelPost, panelPut, usePanel, usePanelGet, type ServicioPanel } from '../../lib/panel'
import { FOTOS_SERVICIO } from './fotos'
import { Area, Campo, Entrada, Flechas, Interruptor, PieEdicion, SelectorFoto, aNumero, useEdicion } from './Formulario'
import { Hoja } from './Hoja'
import { Cargando, ErrorCarga } from './ui'

/*
 * Servicios: la carta tal como sale en la web, en el mismo orden. Agregar, editar, ocultar y ordenar.
 * No se borra: las citas pasadas apuntan a su servicio. Ocultarlo lo saca de la web y de Reservar.
 */

type Ficha = {
  nombre: string
  minutos: string
  precio: string
  detalle: string
  complemento: boolean
  foto: string
  activo: boolean
}

const VACIA: Ficha = { nombre: '', minutos: '30', precio: '', detalle: '', complemento: false, foto: '', activo: true }

const aFicha = (s: ServicioPanel): Ficha => ({
  nombre: s.nombre,
  minutos: String(s.minutos),
  precio: String(s.precio),
  detalle: s.detalle,
  complemento: s.complemento,
  foto: s.foto ?? '',
  activo: s.activo,
})

export default function Servicios() {
  const { version, refrescar } = usePanel()
  const datos = usePanelGet<ServicioPanel[]>('/servicios', version)
  // El editor queda montado mientras se cierra, para que salga con su animación; n lo reinicia al abrir otra vez
  const [editor, setEditor] = useState<{ s: ServicioPanel | 'nuevo'; abierta: boolean; n: number } | null>(null)
  const abrir = (s: ServicioPanel | 'nuevo') => setEditor((x) => ({ s, abierta: true, n: (x?.n ?? 0) + 1 }))
  const [lista, setLista] = useState<ServicioPanel[] | null>(null)
  const [errorOrden, setErrorOrden] = useState<string | null>(null)
  const [ordenando, setOrdenando] = useState(false)

  // La lista local sigue a la del servidor; al ordenar se mueve al instante
  useEffect(() => {
    if (datos.datos) setLista(datos.datos)
  }, [datos.datos])

  const mover = async (i: number, paso: -1 | 1) => {
    if (!lista) return
    const nueva = [...lista]
    ;[nueva[i], nueva[i + paso]] = [nueva[i + paso], nueva[i]]
    const antes = lista
    setLista(nueva)
    setErrorOrden(null)
    setOrdenando(true)
    try {
      await panelPut('/servicios/orden', { ids: nueva.map((s) => s.id) })
      refrescar()
    } catch (e) {
      setLista(antes)
      setErrorOrden((e as ApiError).message)
    } finally {
      setOrdenando(false)
    }
  }

  const cerrar = useCallback(() => setEditor((x) => x && { ...x, abierta: false }), [])
  const visibles = lista?.filter((s) => s.activo).length ?? 0

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">Servicios</h1>
          <p className="mt-2 text-tinta/65">
            {lista ? `${visibles} en la web${lista.length > visibles ? `, ${lista.length - visibles} ocultos` : ''}. ` : ''}
            Se muestran en este orden en la web y al reservar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => abrir('nuevo')}
          className="inline-flex min-h-11 items-center gap-2 bg-tinta px-5 text-sm font-semibold text-crema transition-colors hover:bg-nogal"
        >
          <Plus size={17} aria-hidden />
          Agregar servicio
        </button>
      </header>

      <section aria-label="Lista de servicios" className="mt-8">
        {datos.estado === 'error' && !lista && <ErrorCarga error={datos.error} reintentar={datos.reintentar} />}
        {datos.estado === 'cargando' && !lista && <Cargando texto="Cargando los servicios…" />}
        {errorOrden && (
          <p role="alert" className="mb-4 border border-nogal/30 bg-nogal/5 px-4 py-3 text-sm">
            {errorOrden}
          </p>
        )}
        {lista && lista.length === 0 && (
          <p className="border-y border-tinta/10 py-12 text-center text-tinta/60">Todavía no hay servicios. Agrega el primero.</p>
        )}
        {lista && lista.length > 0 && (
          <ol className="border-t border-tinta/10">
            {lista.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 border-b border-tinta/10">
                <Flechas
                  nombre={s.nombre}
                  primero={i === 0}
                  ultimo={i === lista.length - 1}
                  disabled={ordenando}
                  onMover={(paso) => void mover(i, paso)}
                />
                <button
                  type="button"
                  onClick={() => abrir(s)}
                  className="group flex min-w-0 flex-1 items-center gap-4 py-3 pr-2 text-left transition-colors hover:bg-tinta/[0.03]"
                >
                  <Miniatura foto={s.foto} apagada={!s.activo} />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${s.activo ? '' : 'text-tinta/50'}`}>{s.nombre}</p>
                    <p className="tabular mt-0.5 font-mono text-sm text-tinta/60">
                      {s.minutos} min · {soles(s.precio)}
                    </p>
                  </div>
                  <div className="hidden shrink-0 flex-wrap justify-end gap-1.5 sm:flex">
                    {s.complemento && <Marca>Solo junto a otro</Marca>}
                    {!s.activo && <Marca fuerte>Oculto</Marca>}
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-tinta/35 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      {editor && <EditorServicio key={editor.n} servicio={editor.s} abierta={editor.abierta} onCerrar={cerrar} />}
    </div>
  )
}

export function Miniatura({ foto, apagada }: { foto: string | null; apagada?: boolean }) {
  return (
    <span className={`grid size-14 shrink-0 place-items-center overflow-hidden bg-tinta/5 ${apagada ? 'opacity-45 grayscale' : ''}`}>
      {foto ? <img src={foto} alt="" loading="lazy" className="size-full object-cover" /> : <ImageOff size={18} className="text-tinta/35" aria-hidden />}
    </span>
  )
}

export function Marca({ children, fuerte = false }: { children: string; fuerte?: boolean }) {
  return (
    <span className={`inline-flex h-6 items-center whitespace-nowrap px-2 text-xs font-semibold ${fuerte ? 'bg-tinta/80 text-crema' : 'bg-roble/25 text-nogal'}`}>
      {children}
    </span>
  )
}

function EditorServicio({
  servicio,
  abierta,
  onCerrar,
}: {
  servicio: ServicioPanel | 'nuevo'
  abierta: boolean
  onCerrar: () => void
}) {
  const { refrescar } = usePanel()
  const nuevo = servicio === 'nuevo'
  const e = useEdicion<Ficha>(
    nuevo ? VACIA : aFicha(servicio),
    (f) => {
      const cuerpo = { ...f, minutos: aNumero(f.minutos), precio: aNumero(f.precio) }
      return nuevo ? panelPost('/servicios', cuerpo) : panelPut(`/servicios/${servicio.id}`, cuerpo)
    },
    () => {
      refrescar()
      onCerrar()
    },
  )

  const pedirCierre = () => {
    if (e.intentarCerrar()) onCerrar()
  }

  return (
    <Hoja
      abierta={abierta}
      titulo={nuevo ? 'Nuevo servicio' : servicio.nombre}
      subtitulo={nuevo ? 'Aparece en la web y en Reservar al guardarlo.' : `Código interno: ${servicio.id}`}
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

          <div className="grid grid-cols-2 gap-4">
            <Campo etiqueta="Duración (min)" ayuda="De 5 en 5." error={e.errores.minutos}>
              {(ids) => (
                <Entrada
                  ids={ids}
                  type="number"
                  inputMode="numeric"
                  min={5}
                  max={240}
                  step={5}
                  value={e.f.minutos}
                  onChange={(x) => e.poner('minutos', x.target.value)}
                  className="tabular font-mono"
                />
              )}
            </Campo>
            <Campo etiqueta="Precio (S/)" error={e.errores.precio}>
              {(ids) => (
                <Entrada
                  ids={ids}
                  inputMode="decimal"
                  placeholder="35"
                  value={e.f.precio}
                  onChange={(x) => e.poner('precio', x.target.value)}
                  className="tabular font-mono"
                />
              )}
            </Campo>
          </div>

          <Campo etiqueta="Descripción" ayuda={`Una o dos frases. ${e.f.detalle.length}/160`} error={e.errores.detalle}>
            {(ids) => <Area ids={ids} value={e.f.detalle} maxLength={160} onChange={(x) => e.poner('detalle', x.target.value)} />}
          </Campo>

          <div className="divide-y divide-tinta/10 border-y border-tinta/10">
            <Interruptor
              titulo="Mostrar en la web"
              texto={e.f.activo ? 'Se ve en Servicios y se puede reservar.' : 'Oculto: no se ve ni se puede reservar. Las citas ya hechas siguen igual.'}
              activo={e.f.activo}
              onCambio={(v) => e.poner('activo', v)}
            />
            <Interruptor
              titulo="Solo junto a otro servicio"
              texto="Como el lavado y masaje: se suma a un corte, no se reserva solo."
              activo={e.f.complemento}
              onCambio={(v) => e.poner('complemento', v)}
            />
          </div>

          <SelectorFoto
            fotos={FOTOS_SERVICIO}
            valor={e.f.foto}
            onCambio={(v) => e.poner('foto', v)}
            error={e.errores.foto}
            sinFotoTexto="Sin foto, la tarjeta muestra solo el nombre y el precio."
          />
        </fieldset>
      </form>
    </Hoja>
  )
}
