import { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, App as AntApp, Spin } from 'antd';
import type { ReactElement } from 'react';
// LandingPage stays eager: it is the public first paint at the apex domain, so it must
// render instantly with no chunk fetch. Every other page is route-split below and loaded
// only when its route is opened — a logged-out visitor never downloads the app, and each
// screen (Reports' charts, the order form's PDF code, etc.) is paid for only on demand.
import LandingPage from './pages/LandingPage';
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const ImpersonatePage = lazy(() => import('./pages/ImpersonatePage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const DeleteAccountPage = lazy(() => import('./pages/DeleteAccountPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage'));
const MeasurementFormPage = lazy(() => import('./pages/MeasurementFormPage'));
const CustomersPage = lazy(() => import('./pages/CustomersPage'));
const CustomerFormPage = lazy(() => import('./pages/CustomerFormPage'));
const WorkPage = lazy(() => import('./pages/WorkPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const ExpensesPage = lazy(() => import('./pages/ExpensesPage'));
const SchedulePage = lazy(() => import('./pages/SchedulePage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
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
// Redirects the short branded link stitchperfect.in/android-app to the app.
// On Android we use an intent:// URL so the Play Store APP opens directly (a plain https
// redirect from JS stays in the browser). Everywhere else we open the web listing.
function AppStoreRedirect() {
  useEffect(() => {
    const PACKAGE = 'com.nupurdesignerboutique';
    const webUrl = `https://play.google.com/store/apps/details?id=${PACKAGE}`;
    const isAndroid = /android/i.test(navigator.userAgent);

    if (!isAndroid) {
      window.location.replace(webUrl);
      return;
    }

    // intent:// opens the Play Store app (com.android.vending); if it can't be resolved,
    // Android itself falls back to browser_fallback_url (the web listing).
    const intentUrl =
      `intent://details?id=${PACKAGE}#Intent;scheme=market;package=com.android.vending;` +
      `S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;

    // Belt-and-suspenders: some in-app browsers silently ignore intent://. If we're still
    // here after a moment (and the Play Store app didn't take over), open the web listing.
    const timer = setTimeout(() => window.location.replace(webUrl), 1500);
    const onHidden = () => { if (document.hidden) clearTimeout(timer); };
    document.addEventListener('visibilitychange', onHidden);

    window.location.href = intentUrl;

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, []);
  return <div style={{ padding: 40, textAlign: 'center' }}>Opening Google Play…</div>;
}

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
          {/* One boundary for every route-split page: while a page's chunk downloads,
              show a full-page spinner. LandingPage is eager, so the apex never waits. */}
          <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spin size="large" /></div>}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/impersonate" element={<ImpersonatePage />} />
              {/* Short, shareable link to the Android app (used in welcome messages) */}
              <Route path="/android-app" element={<AppStoreRedirect />} />
              {/* Public, unauthenticated pages served at the apex domain. */}
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/delete-account" element={<DeleteAccountPage />} />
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
              <Route path="/reports" element={<StaffOnly><ReportsPage /></StaffOnly>} />
              <Route path="/expenses" element={<StaffOnly><ExpensesPage /></StaffOnly>} />
              <Route path="/schedule" element={<StaffOnly><SchedulePage /></StaffOnly>} />
              <Route path="/gallery" element={<StaffOnly><GalleryPage /></StaffOnly>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
}
