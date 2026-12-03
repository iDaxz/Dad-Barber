/*
 * Prepara una foto del celular o la cámara antes de subirla: la endereza, la achica a 1200 px
 * en su lado largo y la pasa a WebP (o JPG si el navegador no sabe hacer WebP).
 * Así una foto de 5 MB llega como 150–300 KB y la web carga rápido.
 */

const LADO_MAXIMO = 1200
const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']

export class FotoInvalida extends Error {}

export async function prepararFoto(archivo: File): Promise<Blob> {
  if (archivo.type && !TIPOS.includes(archivo.type)) {
    throw new FotoInvalida('Ese archivo no es una foto. Usa una imagen JPG, PNG o WebP.')
  }
  let imagen: ImageBitmap
  try {
    imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' })
  } catch {
    throw new FotoInvalida('No pudimos abrir esa foto. Prueba con otra en JPG o PNG.')
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height))
  const ancho = Math.round(imagen.width * escala)
  const alto = Math.round(imagen.height * escala)
  if (ancho < 300 || alto < 300) {
    imagen.close()
    throw new FotoInvalida('La foto es muy pequeña. Usa una de al menos 600 px de alto.')
  }
  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  const ctx = lienzo.getContext('2d')
  if (!ctx) throw new FotoInvalida('Tu navegador no pudo preparar la foto.')
  ctx.drawImage(imagen, 0, 0, ancho, alto)
  imagen.close()

  const aBlob = (tipo: string, calidad: number) =>
    new Promise<Blob | null>((ok) => lienzo.toBlob((b) => ok(b), tipo, calidad))
  const webp = await aBlob('image/webp', 0.85)
  if (webp?.type === 'image/webp') return webp
  const jpg = await aBlob('image/jpeg', 0.86)
  if (!jpg) throw new FotoInvalida('Tu navegador no pudo preparar la foto.')
  return jpg
}
