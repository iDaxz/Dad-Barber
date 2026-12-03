import { createContext, useContext, useEffect, useState } from 'react'
import { ApiError } from './api'

/*
 * Cliente del panel de administración (/api/panel). Usa la cookie de sesión (HttpOnly) y,
 * en todo lo que cambia algo, el token CSRF que el servidor deja en la cookie XSRF-TOKEN.
 */

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '/api'
export const PANEL_BASE = `${BASE}/panel`

export type Estado = 'CONFIRMADA' | 'LLEGO' | 'COMPLETADA' | 'NO_ASISTIO' | 'CANCELADA'

export type Sesion = { nombre: string; correo: string; rol: 'ADMIN' }

export type Cita = {
  codigo: string
  estado: Estado
  siguientes: Estado[]
  barberoId: string
  barbero: string
  servicio: string
  extra: string | null
  minutos: number
  /** ISO con desfase de Lima: "2026-11-17T10:00:00-05:00" */
  inicio: string
  fin: string
  precio: number
  cliente: string
  celular: string
  correo: string | null
  nota: string | null
  creado: string
}

export type Aviso = {
  id: string
  tipo: 'CITA_NUEVA' | 'PEDIDO_NUEVO'
  texto: string
  creado: string
  leido: boolean
  whatsapp: 'PENDIENTE' | 'ENVIADO' | 'FALLO' | 'DESACTIVADO'
  /** DB-… (cita) o PD-… (pedido) */
  codigo: string | null
  /** Día de la cita; null en pedidos */
  fecha: string | null
}

export type Bandeja = { sinLeer: number; avisos: Aviso[] }

/* ---------- Catálogo (Parte 2) ---------- */

export type ServicioPanel = {
  id: string
  nombre: string
  minutos: number
  precio: number
  detalle: string
  /** Solo se reserva junto a otro servicio */
  complemento: boolean
  foto: string | null
  /** false = oculto en la web */
  activo: boolean
  orden: number
}

export type BarberoPanel = {
  id: string
  nombre: string
  /** Como le dicen; sale en Reservar */
  nombreCorto: string
  cargo: string
  /** Rótulo corto sobre el nombre en la página Barberos */
  etiqueta: string
  /** Una frase; sale bajo el nombre en Reservar */
  especialidad: string
  /** Párrafos separados por una línea en blanco */
  bio: string
  /** ISO: 1 = lunes … 7 = domingo */
  dias: number[]
  foto: string
  activo: boolean
  orden: number
  /** Citas ya tomadas desde ahora, por día de la semana (clave ISO como texto) */
  citasProximas: Record<string, number>
  /** Citas de hoy (también las de horas ya pasadas) */
  citasHoy: number
}

/* ---------- Clientes (armados desde sus citas; un cliente = un celular) ---------- */

export type ClienteResumen = {
  celular: string
  /** El de su cita más reciente */
  nombre: string
  correo: string | null
  /** Veces que vino (completada o en el local) */
  visitas: number
  faltas: number
  canceladas: number
  /** Suma de sus citas completadas */
  gastado: number
  /** "2026-10-02" */
  primeraCita: string
  ultimaVisita: string | null
  proxima: { codigo: string; inicio: string; barbero: string; servicio: string } | null
  barberoFrecuente: string | null
  servicioFrecuente: string | null
  /** Citas que ya pasaron y siguen sin marcar (confirmada / en el local) */
  sinMarcar: number
  /** Su cita pasada más reciente que no se canceló, haya venido o no */
  ultimaCita: string | null
}

export type ClienteFicha = { resumen: ClienteResumen; citas: Cita[] }

/* ---------- Pedidos de productos (los hace el cliente desde la web) ---------- */

export type EstadoPedido = 'NUEVO' | 'SEPARADO' | 'ENTREGADO' | 'CANCELADO'

export type PedidoPanel = {
  codigo: string
  estado: EstadoPedido
  siguientes: EstadoPedido[]
  productoId: string
  /** Nombre y tamaño al momento del pedido */
  producto: string
  /** Foto actual del producto */
  foto: string | null
  precio: number
  cantidad: number
  total: number
  cliente: string
  celular: string
  creado: string
  cambiado: string | null
  /** Stock del producto hoy */
  stock: number
  /** Tiene citas: su ficha existe en Clientes */
  esCliente: boolean
}

/* ---------- Resumen (cómo le fue a la barbería en un período) ---------- */

export type PeriodoResumen = 'semana' | 'mes' | 'mes-pasado'

export type IngresosResumen = { total: number; citas: number; pedidos: number }
export type CitasResumen = { atendidas: number; faltas: number; canceladas: number; sinMarcar: number; porVenir: number }

export type Resumen = {
  periodo: PeriodoResumen
  desde: string
  hasta: string
  anteriorDesde: string
  anteriorHasta: string
  ingresos: IngresosResumen
  ingresosAnterior: IngresosResumen
  citas: CitasResumen
  citasAnterior: CitasResumen
  barberos: { id: string; nombre: string; citas: number; ingresos: number }[]
  servicios: { nombre: string; veces: number }[]
  productos: { id: string; nombre: string; unidades: number; total: number }[]
  clientes: { atendidos: number; nuevos: number; volvieron: number }
  /** dia ISO: 1 = lunes … 7 = domingo */
  dias: { dia: number; citas: number }[]
}

export const CATEGORIAS = ['Cabello', 'Barba', 'Afeitado', 'Accesorios'] as const

export type ProductoPanel = {
  id: string
  nombre: string
  categoria: (typeof CATEGORIAS)[number]
  tamano: string
  precio: number
  detalle: string
  stock: number
  foto: string | null
  activo: boolean
  orden: number
  lema: string
  modoUso: string
  beneficios: string[]
  composicion: string
}

/** Estados que ocupan el sillón. */
export const ACTIVOS: Estado[] = ['CONFIRMADA', 'LLEGO']

export const ESTADO_TEXTO: Record<Estado, string> = {
  CONFIRMADA: 'Confirmada',
  LLEGO: 'Llegó',
  COMPLETADA: 'Completada',
  NO_ASISTIO: 'No asistió',
  CANCELADA: 'Cancelada',
}

/** Texto del botón que lleva a cada estado. */
export const ACCION_TEXTO: Record<Estado, string> = {
  CONFIRMADA: 'Confirmar',
  LLEGO: 'Llegó',
  COMPLETADA: 'Completar',
  NO_ASISTIO: 'No asistió',
  CANCELADA: 'Cancelar cita',
}

/** El siguiente paso natural de la cita (el botón principal). */
export function pasoPrincipal(c: Cita): Estado | null {
  const orden: Estado[] = ['LLEGO', 'COMPLETADA']
  return orden.find((e) => c.siguientes.includes(e)) ?? null
}

function leerCookie(nombre: string) {
  const m = document.cookie.match(new RegExp(`(?:^|; )${nombre}=([^;]*)`))
  return m ? decodeURIComponent(m[1]) : null
}

const SIN_CONEXION = 'Parece que no hay conexión. Cuando vuelva, actualizamos el panel.'

async function leerError(res: Response, porDefecto: string) {
  let detail = porDefecto
  let campos: Record<string, string> = {}
  try {
    const b = await res.json()
    if (typeof b?.detail === 'string' && res.status < 500) detail = b.detail
    if (b?.campos && typeof b.campos === 'object') campos = b.campos
  } catch {
    /* sin cuerpo */
  }
  return new ApiError(res.status, detail, campos)
}

/** Avisa a la app cuando la sesión venció (401), para volver a la pantalla de entrada. */
const sesionVencida = new EventTarget()
export const alVencerSesion = (fn: () => void) => {
  sesionVencida.addEventListener('vencida', fn)
  return () => sesionVencida.removeEventListener('vencida', fn)
}

export async function panelGet<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  let res: Response
  try {
    res = await fetch(`${BASE}/panel${path}`, { signal, credentials: 'include', headers: { Accept: 'application/json' } })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new ApiError(0, SIN_CONEXION)
  }
  if (res.status === 401) sesionVencida.dispatchEvent(new Event('vencida'))
  if (!res.ok) throw await leerError(res, 'No pudimos cargar esta información. Inténtalo de nuevo.')
  return res.status === 204 ? null : ((await res.json()) as T)
}

export function panelPost<T>(path: string, body?: unknown): Promise<T | null> {
  return panelEnviar<T>('POST', path, body)
}

export function panelPut<T>(path: string, body: unknown): Promise<T | null> {
  return panelEnviar<T>('PUT', path, body)
}

async function panelEnviar<T>(method: 'POST' | 'PUT', path: string, body?: unknown): Promise<T | null> {
  let res: Response
  try {
    res = await fetch(`${BASE}/panel${path}`, {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-XSRF-TOKEN': leerCookie('XSRF-TOKEN') ?? '',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, SIN_CONEXION)
  }
  if (res.status === 401 && path !== '/entrar') sesionVencida.dispatchEvent(new Event('vencida'))
  if (!res.ok) throw await leerError(res, 'No pudimos guardar el cambio. Inténtalo de nuevo.')
  return res.status === 204 ? null : ((await res.json()) as T)
}

/** Sube una foto ya preparada (ver lib/foto.ts). Devuelve su dirección, por ejemplo /api/fotos/…. */
export async function panelSubirFoto(foto: Blob): Promise<string> {
  let res: Response
  try {
    res = await fetch(`${BASE}/panel/fotos`, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json', 'Content-Type': foto.type, 'X-XSRF-TOKEN': leerCookie('XSRF-TOKEN') ?? '' },
      body: foto,
    })
  } catch {
    throw new ApiError(0, SIN_CONEXION)
  }
  if (res.status === 401) sesionVencida.dispatchEvent(new Event('vencida'))
  if (!res.ok) throw await leerError(res, 'No pudimos subir la foto. Inténtalo de nuevo.')
  return ((await res.json()) as { url: string }).url
}

/* ---------- Contexto del panel ---------- */

export type PanelCtx = {
  sesion: Sesion
  salir: () => void
  /** Sube cada vez que llega una cita nueva o cambia una: las vistas vuelven a cargar. */
  version: number
  refrescar: () => void
  /** Abre el detalle de una cita (por código). */
  abrirCita: (codigo: string, fecha?: string) => void
}

export const PanelContext = createContext<PanelCtx | null>(null)

export function usePanel() {
  const c = useContext(PanelContext)
  if (!c) throw new Error('usePanel fuera del panel')
  return c
}

export type Carga<T> =
  | { estado: 'cargando'; datos?: T; error?: undefined }
  | { estado: 'error'; datos?: T; error: ApiError }
  | { estado: 'listo'; datos: T; error?: undefined }

/** Lee una ruta del panel; vuelve a leer cuando cambia la ruta o la versión. Mantiene los datos previos mientras carga. */
export function usePanelGet<T>(path: string, version: number): Carga<T> & { reintentar: () => void } {
  const [st, setSt] = useState<{ datos?: T; error?: ApiError; clave?: string }>({})
  const [intento, setIntento] = useState(0)
  const clave = `${path}#${version}#${intento}`

  useEffect(() => {
    const ctrl = new AbortController()
    panelGet<T>(path, ctrl.signal)
      .then((datos) => setSt({ datos: datos as T, clave }))
      .catch((e) => {
        if ((e as Error).name !== 'AbortError') setSt((s) => ({ datos: s.datos, error: e as ApiError, clave }))
      })
    return () => ctrl.abort()
  }, [path, clave])

  const reintentar = () => setIntento((n) => n + 1)
  if (st.clave === clave && st.error) return { estado: 'error', error: st.error, datos: st.datos, reintentar }
  if (st.clave === clave && st.datos !== undefined) return { estado: 'listo', datos: st.datos, reintentar }
  return { estado: 'cargando', datos: st.datos, reintentar }
}

/* ---------- Formatos ---------- */

export const hora = (iso: string) => iso.slice(11, 16)
export const fechaDe = (iso: string) => iso.slice(0, 10)
export const minutosDelDia = (iso: string) => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16))

/** "911 222 333" */
export const celularTexto = (c: string) => `${c.slice(0, 3)} ${c.slice(3, 6)} ${c.slice(6)}`

/** "hace 3 min", "hace 2 h", "ayer"… */
export function haceCuanto(iso: string, ahora = Date.now()) {
  const min = Math.max(0, Math.round((ahora - new Date(iso).getTime()) / 60_000))
  if (min < 1) return 'ahora'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'ayer' : `hace ${d} días`
}

/** Hora actual en Lima como minutos del día. */
export function ahoraLimaMinutos() {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date())
    .split(':')
    .map(Number)
  return h * 60 + m
}
