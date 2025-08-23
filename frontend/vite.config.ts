import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // All API requests go to FastAPI (no CORS hassles in dev)
      '/api': 'http://localhost:8000'
    }
  }
})
