// ── Router ─────────────────────────────────────────────────────────────────────
// Single source of truth for all application routes.
// Using createBrowserRouter (React Router v6 data router API).

import { createBrowserRouter } from 'react-router-dom'
import App from '@/App'
import ElectionsPage from '@/features/elections/views/ElectionsPage'
import ElectionDetailsPage from '@/features/elections/views/ElectionDetailsPage'
import AdminPage from '@/features/admin/views/AdminPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <ElectionsPage />,
      },
      {
        path: 'election/:id',
        element: <ElectionDetailsPage />,
      },
      {
        path: 'admin',
        element: <AdminPage />,
      },
    ],
  },
])
