import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En local, /api va a la API de Spring Boot (backend/, puerto 8080).
// En producción se usa VITE_API_URL con la URL pública de la API.
// API_PROXY permite apuntar a otro puerto (ej. http://localhost:8081) sin tocar este archivo.
// changeOrigin en false: la API ve el mismo Host que el navegador, así las peticiones son del mismo
// origen (como en producción detrás de un proxy) y funcionan desde cualquier puerto de vista previa.
const api = { '/api': { target: process.env.API_PROXY ?? 'http://localhost:8080', changeOrigin: false } }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: api },
  preview: { proxy: api },
})
