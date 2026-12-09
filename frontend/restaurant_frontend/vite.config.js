import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      // Запрещаем Vite отслеживать папку .vs (её блокирует Visual Studio)
      ignored: ['**/.vs/**']
    }
  }
})