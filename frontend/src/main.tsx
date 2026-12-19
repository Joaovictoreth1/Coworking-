import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthProvider.tsx'
import { getLegacyCatalogUrl } from './lib/legacyCatalog.ts'

const legacyCatalog = getLegacyCatalogUrl(new URL(window.location.href))
if (legacyCatalog) {
    window.location.replace(legacyCatalog.href)
} else {
    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <AuthProvider>
                <App />
            </AuthProvider>
        </StrictMode>,
    )
}
