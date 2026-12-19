import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1]
const rawBase =
  process.env.VITE_BASE_PATH ??
  (process.env.GITHUB_ACTIONS && repoName ? `/${repoName}/` : '/')
const base = `/${rawBase}/`.replace(/\/+/g, '/')

export default defineConfig({
  base,
  plugins: [tailwindcss(), react()],
  publicDir: 'public',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    dedupe: ['three'],
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/components/liquid-glass/') || id.includes('\\src\\components\\liquid-glass\\')) {
            return 'liquid-glass'
          }
          if (!id.includes('node_modules')) return undefined
          if (id.includes('/three/') || id.includes('\\three\\')) {
            return 'three-core'
          }
          if (id.includes('@react-three/fiber')) {
            return 'r3f'
          }
          if (id.includes('lucide-react')) {
            return 'icons'
          }
          if (
            id.includes('framer-motion') ||
            id.includes('/gsap/') ||
            id.includes('\\gsap\\') ||
            id.includes('/lenis/') ||
            id.includes('\\lenis\\')
          ) {
            return 'motion'
          }
          return undefined
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
