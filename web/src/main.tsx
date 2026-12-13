import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from '@/App'
import { AppProviders } from '@/components/shared/AppProviders'
import './index.css'
import { applyBrand, applyColorTheme } from '@/lib/colorTheme'

// Before the first paint, so a theme never flashes Lunal's colors first.
applyColorTheme()
applyBrand()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProviders>
        <App />
      </AppProviders>
    </BrowserRouter>
  </StrictMode>,
)
