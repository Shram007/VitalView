import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative paths, so the build runs from any folder, such as github.io/VitalView/.
  base: './',
  server: {
    port: 5173,
    // The sample charts live beside this folder, where the backend reads them too.
    fs: { allow: ['..'] },
    proxy: { '/api': 'http://localhost:8000' },
  },
})
