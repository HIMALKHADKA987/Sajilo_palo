import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          // Core React runtime
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          // Charting library (heaviest dependency)
          'vendor-charts': ['recharts'],
          // QR scanning (camera heavy)
          'vendor-qr': ['html5-qrcode', 'qrcode.react'],
          // Real-time socket
          'vendor-socket': ['socket.io-client'],
          // Icon library
          'vendor-icons': ['lucide-react'],
        }
      }
    }
  }
})

