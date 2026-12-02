import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { libraryItems } from './libraryCatalog'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline support (built app only): save the app and all ceremony files on the device.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      await navigator.serviceWorker.ready
      const appFiles = [...document.querySelectorAll('script[src], link[rel="stylesheet"], link[rel="icon"], link[rel="manifest"]')]
        .map((element) => element.src || element.href)
      registration.active?.postMessage({
        type: 'cache-files',
        urls: [...new Set([...appFiles, ...libraryItems.map((item) => new URL(item.url, window.location.href).href)])],
      })
    } catch {
      // Offline mode is a bonus; the app works normally without it.
    }
  })
}
