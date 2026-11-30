import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import PermitWorkspace from './components/PermitWorkspace'
import './styles.css'
import './agents.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PermitWorkspace />
  </StrictMode>,
)
