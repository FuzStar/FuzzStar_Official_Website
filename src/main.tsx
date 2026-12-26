import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import { BUILD_INFO } from './build-info'
import './styles.css'

console.info(`[FuzzStar] v${BUILD_INFO.version} · build ${BUILD_INFO.buildId} · ${BUILD_INFO.requirementId}`)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
