import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', strictPort: true, fs: { strict: true } },
  build: { target: 'es2022', assetsInlineLimit: 2048, chunkSizeWarningLimit: 760 },
})
