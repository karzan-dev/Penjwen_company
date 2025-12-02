import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ⚡ چاکەترین گونجاوی بۆ Vite 5+
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'all-baboons-bake.loca.lt' // 👈 ئەمە زیاد بکە
    ],
  },
})
