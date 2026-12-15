import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { LessonsProvider } from './state/LessonsContext'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LessonsProvider>
        <App />
      </LessonsProvider>
    </BrowserRouter>
  </StrictMode>,
)
