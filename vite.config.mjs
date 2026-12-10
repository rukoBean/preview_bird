import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

import { catalogPlugin } from './scripts/lib/catalog-plugin.mjs'

export default defineConfig({
  base: '/',
  plugins: [vue(), catalogPlugin()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { outDir: 'dist' },
  server: { port: 5182, strictPort: true },
  preview: { port: 4182, strictPort: true },
})
