import React from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { router } from './router/router'
import './index.css'
import logger from './logger'
import ErrorBoundary from '@/components/ErrorBoundary'

const log = logger.withContext('main')
log.info('Application bootstrapping', { env: import.meta.env.VITE_NETWORK ?? 'local' })

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </React.StrictMode>,
)
