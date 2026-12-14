import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider, App as AntApp, Spin } from 'antd'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AppLayout } from './components/AppLayout'
import { LoginPage } from './pages/LoginPage'

// Every protected page is route-split and loaded only when opened. These pages use named
// exports, so each import is mapped to a `default` for React.lazy. LoginPage stays eager
// as the entry point. Reduces the initial download to the shell + the first page hit.
const RolesPage = lazy(() => import('./pages/RolesPage').then((m) => ({ default: m.RolesPage })))
const RoleDetailPage = lazy(() => import('./pages/RoleDetailPage').then((m) => ({ default: m.RoleDetailPage })))
const UsersPage = lazy(() => import('./pages/UsersPage').then((m) => ({ default: m.UsersPage })))
const WorkTypesPage = lazy(() => import('./pages/WorkTypesPage').then((m) => ({ default: m.WorkTypesPage })))
const MeasurementOrderPage = lazy(() => import('./pages/MeasurementOrderPage').then((m) => ({ default: m.MeasurementOrderPage })))
const BoutiquesPage = lazy(() => import('./pages/BoutiquesPage').then((m) => ({ default: m.BoutiquesPage })))
const SuperAdminsPage = lazy(() => import('./pages/SuperAdminsPage').then((m) => ({ default: m.SuperAdminsPage })))
const BoutiqueSettingsPage = lazy(() => import('./pages/BoutiqueSettingsPage').then((m) => ({ default: m.BoutiqueSettingsPage })))
const AppVersionPage = lazy(() => import('./pages/AppVersionPage').then((m) => ({ default: m.AppVersionPage })))

export default function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#7c3aed',
          borderRadius: 8,
        },
      }}
    >
      <AntApp>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spin size="large" /></div>}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/roles" replace />} />
                  <Route path="/roles" element={<RolesPage />} />
                  <Route path="/roles/:uid" element={<RoleDetailPage />} />
                  <Route path="/users" element={<UsersPage />} />
                  <Route path="/work-types" element={<WorkTypesPage />} />
                  <Route path="/measurement-order" element={<MeasurementOrderPage />} />
                  <Route path="/boutiques" element={<BoutiquesPage />} />
                  <Route path="/super-admins" element={<SuperAdminsPage />} />
                  <Route path="/app-version" element={<AppVersionPage />} />
                  <Route path="/settings" element={<BoutiqueSettingsPage />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </AntApp>
    </ConfigProvider>
  )
}
