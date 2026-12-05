import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import App from './App'
import { AuthProvider } from './contexts/AuthContext'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          theme="light"
          className="z-50"
          toastOptions={{
            className: 'bg-white border-rosa-200',
            style: { borderRadius: '1rem' },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)