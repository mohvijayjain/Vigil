import tailwindcss from 'file:///E:/Sentinel-AI/web/node_modules/@tailwindcss/vite/dist/index.mjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))

export default {
  root: here,
  base: './',
  plugins: [tailwindcss()],
  build: { outDir: path.join(here, 'dist'), emptyOutDir: true, assetsInlineLimit: 0 },
}
