import { createContext, useContext } from 'react'

/** done = la intro ya terminó (o no corresponde mostrarla). */
export const IntroContext = createContext({ done: true })
export const useIntro = () => useContext(IntroContext)
