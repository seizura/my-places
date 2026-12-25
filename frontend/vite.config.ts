import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), svgr()],
  
  server: {
    host: true,        // эквивалент "0.0.0.0"
    port: 5173,
    strictPort: true,  // порт прокинут в compose как 5173:5173, автосмена сломала бы проброс
    // В Docker на Windows-хосте события ФС не долетают в контейнер — включаем polling флагом из compose
    watch: { usePolling: !!process.env.CHOKIDAR_USEPOLLING },
    proxy: {
      '/api': {
        target: process.env.API_URL ?? 'http://localhost:1337',
        changeOrigin: true,
      },
      '/uploads': {
        target: process.env.API_URL ?? 'http://localhost:1337',
        changeOrigin: true,
      },
    },
  },
})
