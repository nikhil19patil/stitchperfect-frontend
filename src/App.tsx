import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider, App as AntApp } from 'antd'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AppLayout } from './components/AppLayout'
import { LoginPage } from './pages/LoginPage'
import { RolesPage } from './pages/RolesPage'
import { RoleDetailPage } from './pages/RoleDetailPage'
import { UsersPage } from './pages/UsersPage'
import { WorkTypesPage } from './pages/WorkTypesPage'
import { BoutiquesPage } from './pages/BoutiquesPage'
import { SuperAdminsPage } from './pages/SuperAdminsPage'
import { BoutiqueSettingsPage } from './pages/BoutiqueSettingsPage'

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
                <Route path="/boutiques" element={<BoutiquesPage />} />
                <Route path="/super-admins" element={<SuperAdminsPage />} />
                <Route path="/settings" element={<BoutiqueSettingsPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </AntApp>
    </ConfigProvider>
  )
}
