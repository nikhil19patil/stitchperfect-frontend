import { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntApp, Spin } from 'antd';
import type { ReactElement } from 'react';
import LoginPage from './pages/LoginPage';
import LandingPage from './pages/LandingPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsPage from './pages/TermsPage';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import MeasurementFormPage from './pages/MeasurementFormPage';
import CustomersPage from './pages/CustomersPage';
import CustomerFormPage from './pages/CustomerFormPage';
import WorkPage from './pages/WorkPage';
// Split out: Reports is the only screen that needs the charting library, and it is a
// bigger download than the rest of the app put together. Everyone else — including
// customers, who cannot open it at all — should not pay for it on first load.
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
import Layout from './components/Layout';
import { colors } from './theme';
import { getAccessibleBoutiques } from './api/auth';
import { loadPermissions, arePermissionsLoaded, can, isSelfOnly } from './permissions';

function RequireAuth({ children }: { children: ReactElement }) {
  const token = localStorage.getItem('token');
  // Some endpoints (e.g. work entries) require X-Boutique-ID, and the UI gates
  // buttons by permissions. Ensure both are resolved before rendering protected
  // pages, even for older sessions that predate this logic.
  const [ready, setReady] = useState(
    () => !!localStorage.getItem('boutiqueUid') && arePermissionsLoaded()
  );

  useEffect(() => {
    if (!token || ready) return;
    (async () => {
      let boutiqueUid = localStorage.getItem('boutiqueUid');
      if (!boutiqueUid) {
        try {
          const boutiques = await getAccessibleBoutiques();
          if (boutiques.length > 0) {
            boutiqueUid = boutiques[0].uid;
            localStorage.setItem('boutiqueUid', boutiques[0].uid);
            localStorage.setItem('boutiqueName', boutiques[0].name);
          }
        } catch {
          /* best-effort */
        }
      }
      if (boutiqueUid && !arePermissionsLoaded()) {
        await loadPermissions(boutiqueUid);
      }
      setReady(true);
    })();
  }, [token, ready]);

  if (!token) return <Navigate to="/login" replace />;
  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }
  return children;
}

function AppLayout({ children }: { children: ReactElement }) {
  return (
    <RequireAuth>
      <Layout>{children}</Layout>
    </RequireAuth>
  );
}

/**
 * Staff-only routes. A customer ("own records only") reaching one by typing the URL
 * or following a stale bookmark is sent back to their orders rather than shown a page
 * of failed requests.
 */
function StaffOnly({ children }: { children: ReactElement }) {
  if (isSelfOnly()) return <Navigate to="/orders" replace />;
  return <AppLayout>{children}</AppLayout>;
}

// The apex path serves two audiences from one build: a logged-out visitor to
// stitchperfect.in gets the public marketing page; a logged-in staff member (the same
// build is served at app.stitchperfect.in) gets their dashboard, exactly as before —
// so every existing navigate('/') keeps landing on the app.
function RootRoute() {
  return localStorage.getItem('token') ? <Landing /> : <LandingPage />;
}

// Landing: dashboard if allowed, otherwise the first feature the user can view.
function Landing() {
  if (isSelfOnly()) return <Navigate to="/orders" replace />;
  if (can('dashboard', 'view')) return <AppLayout><DashboardPage /></AppLayout>;
  if (can('orders', 'view')) return <Navigate to="/orders" replace />;
  if (can('users', 'view')) return <Navigate to="/customers" replace />;
  if (can('work', 'view')) return <Navigate to="/work" replace />;
  if (can('reports', 'view')) return <Navigate to="/reports" replace />;
  return <AppLayout><DashboardPage /></AppLayout>;
}

export default function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: colors.primary,
          colorLink: colors.primary,
          borderRadius: 10,
        },
      }}
    >
      <AntApp>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            {/* Public, unauthenticated pages served at the apex domain. */}
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/" element={<RootRoute />} />
            <Route path="/orders" element={<AppLayout><OrdersPage /></AppLayout>} />
            <Route path="/orders/new" element={<StaffOnly><MeasurementFormPage mode="create" /></StaffOnly>} />
            <Route path="/orders/:orderUid" element={<AppLayout><OrderDetailPage /></AppLayout>} />
            <Route path="/orders/:orderUid/add-item" element={<StaffOnly><MeasurementFormPage mode="add" /></StaffOnly>} />
            <Route path="/orders/:orderUid/edit-item/:orderItemUid" element={<StaffOnly><MeasurementFormPage mode="edit" /></StaffOnly>} />
            <Route path="/customers" element={<StaffOnly><CustomersPage /></StaffOnly>} />
            <Route path="/customers/new" element={<StaffOnly><CustomerFormPage mode="add" /></StaffOnly>} />
            <Route path="/customers/:uid/edit" element={<StaffOnly><CustomerFormPage mode="edit" /></StaffOnly>} />
            <Route path="/work" element={<StaffOnly><WorkPage /></StaffOnly>} />
            <Route
              path="/reports"
              element={
                <StaffOnly>
                  <Suspense fallback={<div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>}>
                    <ReportsPage />
                  </Suspense>
                </StaffOnly>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
}
