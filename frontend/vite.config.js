import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Khi chay "npm run dev", moi lenh goi /api duoc chuyen toi backend Spring Boot (mac dinh cong 8080).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': { target: process.env.VITE_BACKEND || 'http://localhost:8080', changeOrigin: true },
    },
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) return 'charts'
            if (id.includes('antd') || id.includes('@ant-design') || id.includes('rc-')) return 'antd'
          }
        },
      },
    },
  },
})
