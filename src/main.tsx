import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { sampleProject } from '@/sample'
import { startPersistence } from '@/store'
import './index.css'

void startPersistence(sampleProject)
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
