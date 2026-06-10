import { createBrowserRouter, Navigate } from 'react-router-dom'
import App from '@/App'
import VoterPage from '@/features/elections/views/VoterPage'
import ElectionDetailsPage from '@/features/elections/views/ElectionDetailsPage'
import AdminPage from '@/features/admin/views/AdminPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <Navigate to="/elections" replace />,
      },
      {
        path: 'elections',
        element: <VoterPage />,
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
