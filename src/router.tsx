import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/ui/ProtectedRoute';
import { RoleGuard } from './components/ui/RoleGuard';

import AuthPage from './pages/AuthPage';
import AuditLogPage from './pages/AuditLogPage';
import HomePage from './pages/HomePage';
import MyReservationsPage from './pages/MyReservationsPage';
import ReservationDetailsPage from './pages/ReservationDetailsPage';
import ReservationsPage from './pages/ReservationsPage';
import ServicesPage from './pages/ServicesPage';
import StaffDashboardPage from './pages/StaffDashboardPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AuthPage />,
  },
  {
    path: '/app',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/app/home" replace /> },
      { path: 'home', element: <HomePage /> },
      {
        path: 'services',
        element: (
          <RoleGuard roles={['staff', 'admin']}>
            <ServicesPage />
          </RoleGuard>
        ),
      },
      {
        path: 'reservations/new',
        element: <ReservationsPage />,
      },
      {
        path: 'my-reservations',
        element: <MyReservationsPage />,
      },
      {
        path: 'reservations/:id',
        element: <ReservationDetailsPage />,
      },
      {
        path: 'staff',
        element: (
          <RoleGuard roles={['staff', 'admin']}>
            <StaffDashboardPage />
          </RoleGuard>
        ),
      },
      {
        path: 'audit-log',
        element: (
          <RoleGuard roles={['admin']}>
            <AuditLogPage />
          </RoleGuard>
        ),
      },
    ],
  },
]);