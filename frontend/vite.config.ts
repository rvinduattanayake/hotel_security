import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// The built app is served by Apache from /hotel_security/app/ and talks to the
// plain-PHP API at /hotel_security/api/. In dev, Vite proxies API calls to Apache
// (override with VITE_API_TARGET, e.g. a `php -S` server).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    base: '/hotel_security/app/',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, './src') },
    },
    server: {
      proxy: {
        '/hotel_security/api': {
          target: env.VITE_API_TARGET || 'http://localhost',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: '../app',
      emptyOutDir: true,
    },
  }
})
