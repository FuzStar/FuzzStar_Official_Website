import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const buildId = (process.env.GITHUB_SHA || process.env.CF_PAGES_COMMIT_SHA || process.env.CI_COMMIT_SHA || 'local').slice(0, 12)

export default defineConfig({
  define: {
    __BUILD_VERSION__: JSON.stringify(String(pkg.version || '0.0.0')),
    __BUILD_ID__: JSON.stringify(buildId),
    __REQUIREMENT_ID__: JSON.stringify('FSW-2026-12-26-01'),
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': resolve(import.meta.dirname, 'src') },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
