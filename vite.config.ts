import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react({ compiler: true }), cloudflare()],
  server: { port: 8787, strictPort: true },
})
