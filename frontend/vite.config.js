import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `npm run dev:phone` uses mode "phone": serves over https on the local network,
// because phone browsers only allow the microphone (voice search, recording) on https.
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'phone' && basicSsl()].filter(Boolean),
}))
