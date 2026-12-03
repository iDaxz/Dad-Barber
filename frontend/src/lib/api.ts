import { useCallback, useEffect, useState } from 'react'

/** Cliente de la API de Dad Barber (backend/, Spring Boot). */

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '/api'

export type Categoria = 'Cabello' | 'Barba' | 'Afeitado' | 'Accesorios'
export const CATEGORIAS: Categoria[] = ['Cabello', 'Barba', 'Afeitado', 'Accesorios']

export type ApiBarbero = {
  id: string
  nombre: string
  nombreCorto: string
  cargo: string
  especialidad: string
  etiqueta: string
  foto: string
  /** ISO: 1 = lunes … 7 = domingo */
  dias: number[]
  /** Biografía en párrafos */
  bio: string[]
}

export type ApiServicio = {
  id: string
  nombre: string
  minutos: number
  precio: number
  detalle: string
  complemento: boolean
  foto: string | null
}

export type ApiProducto = {
  id: string
  nombre: string
  categoria: Categoria
  tamano: string
  precio: number
  detalle: string
  disponible: boolean
  stock: number
  foto: string | null
  /** Frase corta bajo el nombre */
  lema: string
  modoUso: string
  beneficios: string[]
  composicion: string
}

export type ApiProxima = { barberoId: string; fecha: string | null; hora: string | null }

export type ApiHorario = { diaSemana: number; abre: string; cierra: string }

export type ApiDia = {
  fecha: string
  abierto: boolean
  aviso: string | null
  duracionMinutos: number
  barberos: { barberoId: string; nombre: string; atiende: boolean; horas: string[] }[]
}

/** Hora apartada por 5 minutos. Fechas con desfase de Lima (ISO). */
export type ApiBloqueo = { token: string; barberoId: string; barbero: string; inicio: string; fin: string; expira: string }

export type ApiTicket = {
  codigo: string
  estado: string
  servicio: string
  extra: string | null
  barbero: string
  inicio: string
  fin: string
  precio: number
  cliente: string
}

/** Error con el mensaje listo para mostrar (campo "detail" de ProblemDetail). */
export class ApiError extends Error {
  status: number
  /** Errores de formulario por campo (400 de validación). */
  campos: Record<string, string>
  constructor(status: number, message: string, campos: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.campos = campos
  }
}

/** POST / DELETE con cuerpo JSON. status 0 = sin conexión. */
export async function apiSend<T>(method: 'POST' | 'DELETE', path: string, body?: unknown, keepalive = false): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      keepalive,
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      0,
      path === '/pedidos'
        ? 'Parece que no hay conexión. Revisa tu internet e inténtalo de nuevo.'
        : 'Parece que no hay conexión. Cuando vuelva, actualizamos las horas libres.',
    )
  }
  if (!res.ok) {
    // Texto aprobado (7.7) al confirmar; al apartar todavía no hay hora guardada
    let detail = path === '/reservas'
      ? 'No pudimos guardar tu cita. Tu hora sigue guardada; inténtalo de nuevo.'
      : path === '/pedidos'
        ? 'No pudimos guardar tu pedido. Inténtalo de nuevo.'
        : 'No pudimos guardar esa hora. Inténtalo de nuevo.'
    let campos: Record<string, string> = {}
    try {
      const b = await res.json()
      if (typeof b?.detail === 'string' && res.status < 500) detail = b.detail
      if (b?.campos && typeof b.campos === 'object') campos = b.campos
    } catch {
      /* sin cuerpo */
    }
    throw new ApiError(res.status, detail, campos)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

const SIN_CONEXION = 'Parece que no hay conexión. Cuando vuelva, actualizamos los datos.'

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { signal, headers: { Accept: 'application/json' } })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new ApiError(0, SIN_CONEXION)
  }
  if (!res.ok) {
    let detail = 'No pudimos cargar esta información. Inténtalo de nuevo.'
    try {
      const body = await res.json()
      if (typeof body?.detail === 'string') detail = body.detail
    } catch {
      /* respuesta sin cuerpo JSON */
    }
    throw new ApiError(res.status, detail)
  }
  return res.json() as Promise<T>
}

// Caché en memoria por ruta: volver a una página no vuelve a mostrar la carga.
const cache = new Map<string, unknown>()

export type Remote<T> =
  | { status: 'loading'; data?: undefined; error?: undefined; retry: () => void }
  | { status: 'error'; data?: undefined; error: ApiError; retry: () => void }
  | { status: 'ready'; data: T; error?: undefined; retry: () => void }

/** Lee una ruta de la API con estados de carga, error y reintento. */
export function useApi<T>(path: string | null): Remote<T> {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: ApiError }>(() => ({
    path,
    data: path ? (cache.get(path) as T | undefined) : undefined,
  }))
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!path) return
    const ctrl = new AbortController()
    apiGet<T>(path, ctrl.signal)
      .then((data) => {
        cache.set(path, data)
        setState({ path, data })
      })
      .catch((e) => {
        if ((e as Error).name !== 'AbortError') setState({ path, error: e as ApiError })
      })
    return () => ctrl.abort()
  }, [path, attempt])

  const retry = useCallback(() => {
    if (path) cache.delete(path)
    setState({ path })
    setAttempt((n) => n + 1)
  }, [path])

  // Mientras la ruta cambia, usar la caché de la nueva ruta si existe
  const current = state.path === path ? state : { path, data: path ? (cache.get(path) as T | undefined) : undefined }
  if (current.error) return { status: 'error', error: current.error, retry }
  if (current.data !== undefined) return { status: 'ready', data: current.data, retry }
  return { status: 'loading', retry }
}

/* ---------- Formatos ---------- */

export const soles = (n: number) => `S/ ${Number.isInteger(n) ? n : n.toFixed(2)}`

const DIAS_CORTOS = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const DIAS_LETRA = ['', 'L', 'M', 'M', 'J', 'V', 'S', 'D']

/** [1,2,3,4,5] → "Lun – Vie"; [1,2,3,5,6] → "Lun – Sáb, libre jue" */
export function diasTexto(dias: number[]): string {
  const set = new Set(dias)
  const min = Math.min(...dias)
  const max = Math.max(...dias)
  const huecos = []
  for (let d = min; d <= max; d++) if (!set.has(d)) huecos.push(DIAS_CORTOS[d].toLowerCase())
  const rango = `${DIAS_CORTOS[min]} – ${DIAS_CORTOS[max]}`
  return huecos.length ? `${rango}, libre ${huecos.join(' y ')}` : rango
}

/** "2026-11-11" → "Hoy" / "Mañana" / "Jueves 13" (fecha de Lima). */
export function diaRelativo(fecha: string): string {
  const hoy = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Lima' }))
  hoy.setHours(0, 0, 0, 0)
  const [y, m, d] = fecha.split('-').map(Number)
  const f = new Date(y, m - 1, d)
  const diff = Math.round((f.getTime() - hoy.getTime()) / 86_400_000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Mañana'
  const nombre = f.toLocaleDateString('es-PE', { weekday: 'long' })
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${d}`
}
