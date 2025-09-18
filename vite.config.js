import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Prefer .enva if present to inject VITE_* vars
  const root = process.cwd()
  const enva = path.join(root, '.enva')
  if (fs.existsSync(enva)) {
    const parsed = Object.fromEntries(
      fs.readFileSync(enva, 'utf-8')
        .split('\n')
        .map(l => l.trim())
        .filter(l => l && !l.startsWith('#'))
        .map(l => {
          const idx = l.indexOf('=')
          const k = l.slice(0, idx)
          const v = l.slice(idx + 1)
          return [k, v]
        })
    )
    for (const [k, v] of Object.entries(parsed)) {
      if (k.startsWith('VITE_') && !(k in process.env)) {
        process.env[k] = v
      }
    }
  }

  const env = loadEnv(mode, root, '')

  return {
    plugins: [react()],
    server: {
      port: 3000,
      open: true
    },
    define: {
      'process.env': env
    }
  }
})