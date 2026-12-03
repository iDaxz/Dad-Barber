import { ArrowLeft, ArrowRight, ImageUp, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { diasTexto, type ApiError } from '../../lib/api'
import { FotoInvalida, prepararFoto } from '../../lib/foto'
import { panelPost, panelPut, panelSubirFoto, usePanel, usePanelGet, type BarberoPanel } from '../../lib/panel'
import { DIAS } from './Barberos'
import { FOTOS_BARBERO } from './fotos'
import { Area, Campo, Entrada, Interruptor, PieEdicion, useEdicion } from './Formulario'
import { Cargando, ErrorCarga } from './ui'

/*
 * Perfil de un barbero (o uno nuevo): el formulario a la izquierda y, a la derecha, cómo queda
 * en la web mientras se escribe: su perfil en la página Barberos y su ficha en Reservar.
 * En el celular, las dos cosas van en pestañas.
 */

type Ficha = {
  nombre: string
  nombreCorto: string
  cargo: string
  etiqueta: string
  especialidad: string
  bio: string
  dias: number[]
  foto: string
  activo: boolean
}

const VACIA: Ficha = {
  nombre: '',
  nombreCorto: '',
  cargo: 'Barbero',
  etiqueta: '',
  especialidad: '',
  bio: '',
  dias: [1, 2, 3, 4, 5, 6],
  foto: '',
  activo: true,
}

const aFicha = (b: BarberoPanel): Ficha => ({
  nombre: b.nombre,
  nombreCorto: b.nombreCorto,
  cargo: b.cargo,
  etiqueta: b.etiqueta,
  especialidad: b.especialidad,
  bio: b.bio,
  dias: [...b.dias].sort(),
  foto: b.foto,
  activo: b.activo,
})

const parrafos = (bio: string) =>
  bio
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

export default function BarberoEditor() {
  const { id = 'nuevo' } = useParams()
  const { version } = usePanel()
  const datos = usePanelGet<BarberoPanel[]>('/barberos', version)

  if (!datos.datos) {
    return datos.estado === 'error' ? <ErrorCarga error={datos.error} reintentar={datos.reintentar} /> : <Cargando texto="Abriendo el perfil…" />
  }
  const barbero = id === 'nuevo' ? 'nuevo' : datos.datos.find((b) => b.id === id)
  if (!barbero) {
    return <p className="py-16 text-center text-tinta/60">Ese barbero ya no existe. Vuelve al equipo.</p>
  }
  // Se monta una vez con los datos; los cambios de otros (refrescos) no pisan lo que se está escribiendo
  return <Editor key={id} barbero={barbero} equipo={datos.datos} />
}

function Editor({ barbero, equipo }: { barbero: BarberoPanel | 'nuevo'; equipo: BarberoPanel[] }) {
  const navigate = useNavigate()
  const { refrescar } = usePanel()
  const nuevo = barbero === 'nuevo'
  const volver = () => navigate('/panel/barberos')
  const e = useEdicion<Ficha>(
    nuevo ? VACIA : aFicha(barbero),
    (f) => (nuevo ? panelPost('/barberos', f) : panelPut(`/barberos/${barbero.id}`, f)),
    () => {
      refrescar()
      volver()
    },
  )
  const [vista, setVista] = useState<'editar' | 'previa'>('editar')

  const pedirSalida = () => {
    if (e.intentarCerrar()) volver()
  }

  // En la web, el primero del equipo sale como "El maestro" en vez de su etiqueta
  // (el nuevo entra al final, así que solo es el primero si no hay nadie más visible)
  const primeroVisible = equipo.find((b) => b.activo || (!nuevo && b.id === barbero.id && e.f.activo))
  const esElPrimero = e.f.activo && (nuevo ? !primeroVisible : primeroVisible?.id === barbero.id)

  const afectadas = nuevo
    ? []
    : Object.entries(barbero.citasProximas)
        .map(([d, n]) => ({ dia: Number(d), n }))
        .filter(({ dia }) => !e.f.activo || !e.f.dias.includes(dia))
  const totalAfectadas = afectadas.reduce((s, a) => s + a.n, 0)
  const corto = e.f.nombreCorto.trim() || e.f.nombre.trim().split(' ')[0] || 'Este barbero'

  const alternarDia = (n: number) =>
    e.poner('dias', e.f.dias.includes(n) ? e.f.dias.filter((d) => d !== n) : [...e.f.dias, n].sort())

  return (
    <div className="pb-28">
      <button
        type="button"
        onClick={pedirSalida}
        className="-ml-2 inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-tinta/65 hover:text-tinta"
      >
        <ArrowLeft size={16} aria-hidden />
        Equipo
      </button>
      <header className="mt-2">
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-none text-tinta">
          {nuevo ? e.f.nombre.trim() || 'Nuevo barbero' : barbero.nombre}
        </h1>
        <p className="mt-2 text-tinta/60">
          {nuevo ? 'Sale en la web y en Reservar apenas lo agregues.' : 'Lo que cambies se ve en la web al guardar.'}
        </p>
      </header>

      {/* Celular: editar o ver cómo queda */}
      <div role="tablist" aria-label="Vista" className="mt-6 grid grid-cols-2 border border-tinta/15 p-1 lg:hidden">
        {(['editar', 'previa'] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={vista === v}
            onClick={() => setVista(v)}
            className={`min-h-10 text-sm font-semibold transition-colors ${vista === v ? 'bg-tinta text-crema' : 'text-tinta/60'}`}
          >
            {v === 'editar' ? 'Editar' : 'Cómo se ve'}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] xl:gap-16">
        <form
          id="form-edicion"
          noValidate
          className={vista === 'editar' ? '' : 'hidden lg:block'}
          onSubmit={(ev) => {
            ev.preventDefault()
            void e.guardar()
          }}
        >
          <Seccion titulo="Retrato" texto="Sale grande en la página Barberos y en su ficha al reservar.">
            <Retrato foto={e.f.foto} error={e.errores.foto} onCambio={(v) => e.poner('foto', v)} />
          </Seccion>

          <Seccion titulo="Cómo se presenta">
            <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
              <Campo etiqueta="Nombre completo" error={e.errores.nombre}>
                {(ids) => <Entrada ids={ids} value={e.f.nombre} maxLength={40} onChange={(x) => e.poner('nombre', x.target.value)} />}
              </Campo>
              <Campo etiqueta="Cómo le dicen" ayuda="En Reservar y en el botón." error={e.errores.nombreCorto}>
                {(ids) => (
                  <Entrada ids={ids} value={e.f.nombreCorto} maxLength={16} onChange={(x) => e.poner('nombreCorto', x.target.value)} />
                )}
              </Campo>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Campo etiqueta="Cargo" ayuda="Barbero, Maestro barbero…" error={e.errores.cargo}>
                {(ids) => <Entrada ids={ids} value={e.f.cargo} maxLength={30} onChange={(x) => e.poner('cargo', x.target.value)} />}
              </Campo>
              <Campo etiqueta="Etiqueta" ayuda="Dos o tres palabras." error={e.errores.etiqueta}>
                {(ids) => <Entrada ids={ids} value={e.f.etiqueta} maxLength={24} onChange={(x) => e.poner('etiqueta', x.target.value)} />}
              </Campo>
            </div>
          </Seccion>

          <Seccion titulo="Lo que hace mejor">
            <Campo etiqueta="Especialidad" ayuda={`Una frase para Reservar. ${e.f.especialidad.length}/80`} error={e.errores.especialidad}>
              {(ids) => (
                <Entrada ids={ids} value={e.f.especialidad} maxLength={80} onChange={(x) => e.poner('especialidad', x.target.value)} />
              )}
            </Campo>
            <Campo
              etiqueta="Descripción"
              ayuda={`Para la página Barberos. Deja una línea en blanco entre párrafos. ${e.f.bio.length}/1200`}
              error={e.errores.bio}
            >
              {(ids) => <Area ids={ids} rows={10} value={e.f.bio} maxLength={1200} onChange={(x) => e.poner('bio', x.target.value)} />}
            </Campo>
          </Seccion>

          <Seccion titulo="Agenda" texto="Solo se le puede reservar estos días, dentro del horario del local.">
            <fieldset>
              <legend className="sr-only">Días que atiende</legend>
              <div className="grid grid-cols-7 gap-1.5">
                {DIAS.map((d) => {
                  const marcado = e.f.dias.includes(d.n)
                  return (
                    <button
                      key={d.n}
                      type="button"
                      aria-pressed={marcado}
                      aria-label={d.nombre}
                      title={d.nombre}
                      onClick={() => alternarDia(d.n)}
                      className={`min-h-12 text-sm font-semibold transition-colors ${
                        marcado ? 'bg-tinta text-crema hover:bg-nogal' : 'border border-tinta/20 text-tinta/55 hover:border-tinta hover:text-tinta'
                      }`}
                    >
                      {d.letra}
                    </button>
                  )
                })}
              </div>
              <p className={`mt-2 text-sm ${e.errores.dias ? 'font-semibold text-nogal' : 'text-tinta/55'}`}>
                {e.errores.dias ?? (e.f.dias.length ? diasTexto(e.f.dias) : 'Ningún día marcado.')}
              </p>
            </fieldset>

            {totalAfectadas > 0 && (
              <div role="status" className="flex gap-3 border border-nogal/30 bg-nogal/5 px-4 py-3 text-sm">
                <TriangleAlert size={18} className="mt-0.5 shrink-0 text-nogal" aria-hidden />
                <p>
                  {corto} ya tiene{' '}
                  <strong>
                    {totalAfectadas} {totalAfectadas === 1 ? 'cita' : 'citas'}
                  </strong>{' '}
                  {e.f.activo ? `el ${afectadas.map((a) => DIAS[a.dia - 1].nombre).join(', el ')}` : 'desde hoy'}. No se cancelan
                  solas: revísalas en la Agenda y avisa a esos clientes.
                </p>
              </div>
            )}

            <div className="border-y border-tinta/10">
              <Interruptor
                titulo="Mostrar en la web"
                texto={
                  e.f.activo
                    ? 'Sale en Barberos y se le puede reservar.'
                    : 'Oculto: no sale en la web ni en Reservar. Sus citas siguen en la Agenda.'
                }
                activo={e.f.activo}
                onCambio={(v) => e.poner('activo', v)}
              />
            </div>
          </Seccion>
        </form>

        <aside aria-label="Cómo se ve en la web" className={vista === 'previa' ? '' : 'hidden lg:block'}>
          <div className="lg:sticky lg:top-20">
            <VistaPrevia f={e.f} corto={corto} esElPrimero={esElPrimero} />
          </div>
        </aside>
      </div>

      {/* Guardar, siempre a mano (en el celular, sobre las pestañas del panel) */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 border-t border-tinta/10 bg-crema/95 px-4 py-3 backdrop-blur md:bottom-0 md:left-60 md:px-10">
        <div className="mx-auto max-w-[80rem]">
          <PieEdicion
            nuevo={nuevo}
            cambiado={e.cambiado}
            guardando={e.guardando}
            error={e.error}
            confirmarSalida={e.confirmarSalida}
            onGuardar={() => void e.guardar()}
            onSeguir={() => e.setConfirmarSalida(false)}
            onDescartar={volver}
            onCerrar={pedirSalida}
          />
        </div>
      </div>
    </div>
  )
}

function Seccion({ titulo, texto, children }: { titulo: string; texto?: string; children: ReactNode }) {
  return (
    <section className="border-t border-tinta/15 py-7 first:border-t-0 first:pt-0">
      <h2 className="font-display text-[1.5rem] leading-tight text-tinta">{titulo}</h2>
      {texto && <p className="mt-1 text-sm text-tinta/55">{texto}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  )
}

/** Foto actual, subir una nueva (o arrastrarla) o usar una de las que ya tiene la web. */
function Retrato({ foto, error, onCambio }: { foto: string; error?: string; onCambio: (url: string) => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [problema, setProblema] = useState<string | null>(null)
  const [encima, setEncima] = useState(false)

  const subir = async (archivo: File | undefined) => {
    if (!archivo) return
    setProblema(null)
    setSubiendo(true)
    try {
      const lista = await prepararFoto(archivo)
      onCambio(await panelSubirFoto(lista))
    } catch (err) {
      setProblema(err instanceof FotoInvalida ? err.message : (err as ApiError).message)
    } finally {
      setSubiendo(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  const mensaje = problema ?? error

  return (
    <div className="flex flex-col gap-5 sm:flex-row">
      <div
        onDragOver={(ev) => {
          ev.preventDefault()
          setEncima(true)
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={(ev) => {
          ev.preventDefault()
          setEncima(false)
          void subir(ev.dataTransfer.files[0])
        }}
        className={`relative aspect-[4/5] w-full max-w-[13rem] shrink-0 overflow-hidden bg-tinta/10 ${
          encima ? 'outline outline-2 outline-offset-2 outline-tinta' : ''
        }`}
      >
        {foto ? (
          <img src={foto} alt="Retrato actual" className="size-full object-cover object-[50%_25%]" />
        ) : (
          <span className="grid size-full place-items-center px-4 text-center text-sm text-tinta/50">Sin retrato todavía</span>
        )}
        {subiendo && (
          <span className="absolute inset-0 grid place-items-center bg-tinta/55 text-sm font-semibold text-crema">
            <span className="inline-flex items-center gap-2">
              <LoaderCircle size={16} className="animate-spin" aria-hidden />
              Subiendo…
            </span>
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <input
          ref={entrada}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(ev) => void subir(ev.target.files?.[0])}
        />
        <button
          type="button"
          disabled={subiendo}
          onClick={() => entrada.current?.click()}
          className="inline-flex min-h-11 items-center gap-2 bg-tinta px-5 text-sm font-semibold text-crema transition-colors hover:bg-nogal disabled:opacity-50"
        >
          <ImageUp size={17} aria-hidden />
          {foto ? 'Subir otra foto' : 'Subir foto'}
        </button>
        <p className="mt-2 text-sm text-tinta/55">
          Vertical, de la cintura para arriba y con la cara en el tercio de arriba. En la computadora también puedes arrastrarla
          sobre el retrato.
        </p>
        {mensaje && (
          <p role="alert" className="mt-2 text-sm font-semibold text-nogal">
            {mensaje}
          </p>
        )}

        <p className="mt-5 text-sm font-semibold">O usa una de la web</p>
        <div role="radiogroup" aria-label="Retratos de la web" className="mt-2 flex gap-2">
          {FOTOS_BARBERO.map((f) => {
            const elegida = foto === f.src
            return (
              <button
                key={f.src}
                type="button"
                role="radio"
                aria-checked={elegida}
                aria-label={f.nombre}
                title={f.nombre}
                onClick={() => onCambio(f.src)}
                className={`aspect-[4/5] w-12 overflow-hidden outline-offset-2 ${
                  elegida ? 'outline outline-2 outline-tinta' : 'opacity-70 outline outline-1 outline-tinta/10 hover:opacity-100'
                }`}
              >
                <img src={f.src} alt="" loading="lazy" className="size-full object-cover object-[50%_25%]" />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** Réplica de lo que se ve en la web: el perfil en Barberos y la ficha en Reservar. */
function VistaPrevia({ f, corto, esElPrimero }: { f: Ficha; corto: string; esElPrimero: boolean }) {
  const bio = parrafos(f.bio)
  return (
    <div>
      <p className="text-sm font-semibold text-tinta/60">En la página Barberos</p>
      <div className="relative mt-2 bg-ebano p-6 text-crema">
        {!f.activo && (
          <p className="mb-5 border border-crema/20 px-3 py-2 text-sm text-crema/75">
            Oculto: así se vería, pero ahora no sale en la web.
          </p>
        )}
        <div className={f.activo ? '' : 'opacity-50'}>
          <div className="aspect-[4/5] w-full max-w-[15rem] overflow-hidden bg-crema/10">
            {f.foto && <img src={f.foto} alt="" className="size-full object-cover object-[50%_25%]" />}
          </div>
          <p className="mt-6 text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-roble">
            {esElPrimero ? 'El maestro' : f.etiqueta || 'Etiqueta'}
          </p>
          <p className="mt-2 font-display text-[2.1rem] font-bold leading-[0.98] tracking-[-0.02em]">{f.nombre || 'Nombre completo'}</p>
          <p className="mt-1.5 text-sm text-crema/55">{f.cargo || 'Cargo'}</p>
          <div className="mt-5 space-y-3 text-[0.95rem] leading-relaxed text-crema/80">
            {bio.length ? bio.map((p, i) => <p key={i}>{p}</p>) : <p className="text-crema/40">Aquí va su descripción.</p>}
          </div>
          <div className="mt-6 border-t border-crema/15 pt-5">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-crema/50">Atiende</p>
            <div className="mt-2 flex gap-1">
              {DIAS.map((d) => (
                <span
                  key={d.n}
                  className={`grid size-7 place-items-center text-[0.7rem] font-semibold ${
                    f.dias.includes(d.n) ? 'bg-roble text-tinta' : 'border border-crema/15 text-crema/35'
                  }`}
                >
                  {d.letra}
                </span>
              ))}
            </div>
          </div>
          <span className="mt-6 inline-flex min-h-11 items-center gap-2 bg-roble px-5 text-sm font-semibold text-tinta">
            Reservar con {corto}
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden />
          </span>
          {esElPrimero && (
            <p className="mt-4 text-xs text-crema/45">Va primero en el equipo, por eso la web lo presenta como «El maestro».</p>
          )}
        </div>
      </div>

      <p className="mt-8 text-sm font-semibold text-tinta/60">Al elegir barbero en Reservar</p>
      <div className={`mt-2 w-44 ${f.activo ? '' : 'opacity-50'}`}>
        <div className="aspect-[4/5] overflow-hidden bg-tinta/10">
          {f.foto && <img src={f.foto} alt="" className="size-full object-cover object-[50%_25%]" />}
        </div>
        <div className="bg-humo px-3.5 pb-4 pt-3">
          <p className="font-display text-[1.25rem] leading-tight text-crema">{corto}</p>
          <p className="mt-0.5 text-[0.8rem] leading-snug text-crema/55">{f.especialidad || 'Su especialidad en una frase'}</p>
        </div>
      </div>
    </div>
  )
}
