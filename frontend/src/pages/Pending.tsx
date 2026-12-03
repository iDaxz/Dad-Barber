import { Link } from 'react-router-dom'

/** Páginas que se construyen en etapas posteriores del plan. */
export default function Pending({ title, stage, text }: { title: string; stage?: string; text?: string }) {
  return (
    <section className="mx-auto flex min-h-[80svh] max-w-[90rem] flex-col justify-center px-4 pt-28 sm:px-8 lg:px-12">
      <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-none">{title}</h1>
      <p className="mt-5 max-w-[48ch] text-lg text-crema/80">{text ?? `Esta página se construye en la ${stage} del proyecto.`}</p>
      <Link to="/" className="mt-8 inline-flex min-h-11 items-center font-semibold text-roble underline hover:text-roble-2">
        Volver al inicio
      </Link>
    </section>
  )
}
