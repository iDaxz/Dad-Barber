import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

const EASE = [0.16, 1, 0.3, 1] as const

type Props = {
  children: ReactNode
  className?: string
  /** Retraso en segundos, para escalonar bloques vecinos. */
  delay?: number
  /** Distancia de entrada en px. */
  y?: number
  as?: 'div' | 'li' | 'header'
}

/** Entrada al hacer scroll: sube y aparece una sola vez. Sin movimiento si el usuario lo pidió. */
export function Reveal({ children, className, delay = 0, y = 28, as = 'div' }: Props) {
  const reduce = useReducedMotion()
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </Tag>
  )
}
