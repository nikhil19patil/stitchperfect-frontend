import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Spin, Result, Button } from 'antd';
import { loadPermissions, clearPermissions } from '../permissions';

/**
 * Cross-app impersonation entry point. A super admin clicks "Impersonate" in the admin
 * console, which opens this route with the session handed over in the URL fragment
 * (`#token=…&userUid=…&boutiqueUid=…&boutiqueName=…`). The fragment is used rather than a
 * query string so the token never reaches the server / access logs. We install that session,
 * scrub the fragment from the URL, load permissions for the target boutique, and drop the
 * super admin into the app as that boutique.
 */
export default function ImpersonatePage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const raw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
    const params = new URLSearchParams(raw);
    const token = params.get('token');
    const userUid = params.get('userUid');
    const boutiqueUid = params.get('boutiqueUid');
    const boutiqueName = params.get('boutiqueName') ?? '';

    if (!token || !userUid || !boutiqueUid) {
      setError('This impersonation link is missing or invalid. Please start again from the admin console.');
      return;
    }

    // Replace any existing session with the impersonated one.
    localStorage.clear();
    clearPermissions();
    localStorage.setItem('token', token);
    localStorage.setItem('userUid', userUid);
    localStorage.setItem('boutiqueUid', boutiqueUid);
    localStorage.setItem('boutiqueName', boutiqueName);
    localStorage.setItem('boutiqueCount', '1');
    // Marker so the app can show an "impersonating" banner and offer a clean exit.
    localStorage.setItem('impersonating', '1');

    // Scrub the token from the address bar / history entry.
    window.history.replaceState(null, '', '/');

    loadPermissions(boutiqueUid)
      .then(() => navigate('/', { replace: true }))
      .catch(() => setError('Could not load this boutique. Your session may have expired — sign in again from the admin console.'));
  }, [navigate]);

  if (error) {
    return (
      <Result
        status="warning"
        title="Impersonation failed"
        subTitle={error}
        extra={<Button type="primary" onClick={() => navigate('/login', { replace: true })}>Go to login</Button>}
      />
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Spin size="large" tip="Entering boutique…" />
    </div>
  );
}
