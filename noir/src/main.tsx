import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'

const params = new URLSearchParams(location.search)
const still = import.meta.env.DEV ? params.get('still') : null

const App = lazy(() => import('./App'))
const StillView = lazy(() => import('./three/StillView').then((m) => ({ default: m.StillView })))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>{still ? <StillView shot={still} /> : <App />}</Suspense>
  </StrictMode>,
)
