import { LoaderCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Emblema, NombreMarca } from '../../components/Logo'
import type { ApiError } from '../../lib/api'
import { panelPost, type Sesion } from '../../lib/panel'

/** Entrada al panel (hoja de datos, 8): Correo · Contraseña · "Entrar al panel". */
export default function Entrar({ onEntrar }: { onEntrar: (s: Sesion) => void }) {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!correo.trim() || !clave) {
      setError('Escribe tu correo y tu contraseña.')
      return
    }
    setEnviando(true)
    setError(null)
    try {
      const s = await panelPost<Sesion>('/entrar', { correo: correo.trim(), clave })
      if (s) onEntrar(s)
    } catch (err) {
      setError((err as ApiError).message)
      setClave('')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="grid min-h-dvh bg-ebano text-crema lg:grid-cols-[1.1fr_1fr]">
      {/* Foto del oficio a la izquierda (solo en pantallas grandes) */}
      <div className="relative hidden overflow-hidden lg:block" aria-hidden>
        <img src="/img/historia-puerta.webp" alt="" className="absolute inset-0 size-full object-cover object-[30%_50%] opacity-60" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_40%,rgba(20,16,13,1)_100%)]" />
      </div>

      <div className="flex flex-col justify-center px-6 py-16 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" className="inline-flex flex-col items-center gap-2.5 text-crema" aria-label="Dad Barber, ir a la web">
            <Emblema className="h-16 w-auto" />
            <NombreMarca className="h-[0.85rem] w-auto" />
          </Link>
          <h1 className="mt-10 font-display text-4xl leading-tight">Panel del local</h1>
          <p className="mt-3 text-crema/65">Las citas del día, la agenda de la semana y los avisos de cada reserva nueva.</p>

          <form onSubmit={enviar} noValidate className="mt-10 space-y-5">
            <label className="block">
              <span className="text-sm font-semibold text-crema/85">Correo</span>
              <input
                type="email"
                autoComplete="username"
                inputMode="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                aria-invalid={error ? true : undefined}
                className="mt-2 block min-h-12 w-full border border-crema/25 bg-humo px-4 text-base text-crema outline-none transition-colors focus:border-roble"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-crema/85">Contraseña</span>
              <input
                type="password"
                autoComplete="current-password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                aria-invalid={error ? true : undefined}
                className="mt-2 block min-h-12 w-full border border-crema/25 bg-humo px-4 text-base text-crema outline-none transition-colors focus:border-roble"
              />
            </label>

            {error && (
              <p role="alert" className="text-sm text-roble-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="flex min-h-12 w-full items-center justify-center gap-2 bg-roble font-semibold text-tinta transition-colors hover:bg-roble-2 disabled:opacity-60"
            >
              {enviando && <LoaderCircle size={17} className="animate-spin" aria-hidden />}
              Entrar al panel
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}
