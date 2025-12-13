import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ⚡ چاکەترین گونجاوی بۆ Vite 5+
export default defineConfig({
  plugins: [react()],
  base: './',
})
