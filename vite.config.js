import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createBoundaryMiddleware } from './server/auth/utils/boundaryTiles.js'

// dev: Vite ตอบ tile ขอบเขตการปกครองเอง (production: server/auth/app.js)
// hook ห้าม return ค่า ไม่งั้น Vite เรียกเป็น post hook
const adminBoundaryTiles = {
  name: 'admin-boundary-tiles',
  configureServer(server) {
    server.middlewares.use(createBoundaryMiddleware())
  },
  configurePreviewServer(server) {
    server.middlewares.use(createBoundaryMiddleware())
  },
}

export default defineConfig({
  plugins: [react(), adminBoundaryTiles],
  // pre-bundle ตั้งแต่ start กัน re-optimize กลางคัน (Invalid hook call)
  optimizeDeps: {
    include: [
      'maplibre-gl',
      '@maplibre/maplibre-gl-leaflet',
      'admin-boundary',
      'admin-boundary/react',
    ],
  },
})
