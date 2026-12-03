import { apiSend, soles, type ApiProducto } from './api'

export type PedidoHecho = { codigo: string; producto: string; cantidad: number; total: number; cliente: string }

/** Guarda el pedido en el local (sale en el panel) y devuelve su código. */
export const crearPedido = (producto: string, cantidad: number, nombre: string, celular: string) =>
  apiSend<PedidoHecho>('POST', '/pedidos', { producto, cantidad, nombre: nombre.trim(), celular })

/** Mensaje de WhatsApp del cliente (hoja de datos, 7.3), ahora con el código del pedido ya guardado. */
export const mensajePedido = (p: PedidoHecho) =>
  [
    'Hola Dad Barber, quiero pedir:',
    `• ${p.producto} × ${p.cantidad} = ${soles(p.total)}`,
    `Pedido: ${p.codigo}`,
    `Nombre: ${p.cliente}`,
    '¿Cuándo puedo recogerlo?',
  ].join('\n')

export const mensajeAgotado = (p: ApiProducto) => `Hola Dad Barber, ¿cuándo vuelve el producto ${p.nombre} ${p.tamano}?`

/* Nombre y celular del último pedido, para no volver a escribirlos (solo en este navegador). */
const CLAVE = 'dad-barber:mis-datos'

export function misDatos(): { nombre: string; celular: string } {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) ?? '{}')
    return { nombre: typeof d.nombre === 'string' ? d.nombre : '', celular: typeof d.celular === 'string' ? d.celular : '' }
  } catch {
    return { nombre: '', celular: '' }
  }
}

export function guardarMisDatos(nombre: string, celular: string) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ nombre: nombre.trim(), celular }))
  } catch {
    /* modo privado o sin espacio: no pasa nada */
  }
}
