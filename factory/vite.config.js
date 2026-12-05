import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Ung dung mo phong NHA MAY (he thong ben ngoai) - goi API tich hop cua VNPT Inventory.
export default defineConfig({
  plugins: [react()],
  server: { port: 5174, host: true },
  build: { chunkSizeWarningLimit: 1600 },
})
