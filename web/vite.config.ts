import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// Builds the static demo into the repository root, which GitHub Pages serves.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { 'next/image': fileURLToPath(new URL('./src/shims/next-image.tsx', import.meta.url)) },
  },
  build: { outDir: '..', emptyOutDir: false, assetsDir: 'assets' },
})
