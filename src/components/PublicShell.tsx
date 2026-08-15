import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from 'antd';
import { colors } from '../theme';

/**
 * Frame for the public, unauthenticated pages (landing, privacy, terms) served at the
 * apex domain. Deliberately separate from the app's authenticated Layout — no boutique
 * switcher, no permissions, just branding, a Login button and legal footer links.
 */
export default function PublicShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const loggedIn = !!localStorage.getItem('token');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: colors.backgroundLight }}>
      <header
        style={{
          position: 'sticky', top: 0, zIndex: 10,
          background: '#fff', borderBottom: `1px solid ${colors.divider}33`,
          padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}
      >
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <img src="/app_logo.png" alt="Stitch Perfect" style={{ width: 34, height: 34, objectFit: 'contain' }} />
          <span style={{ fontSize: 18, fontWeight: 700, color: colors.primary }}>Stitch Perfect</span>
        </Link>
        <Button type="primary" onClick={() => navigate(loggedIn ? '/' : '/login')}>
          {loggedIn ? 'Open App' : 'Login'}
        </Button>
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      <footer
        style={{
          background: '#fff', borderTop: `1px solid ${colors.divider}33`,
          padding: '20px', textAlign: 'center', color: colors.textSecondary, fontSize: 13,
        }}
      >
        <div style={{ display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
          <Link to="/privacy" style={{ color: colors.textSecondary }}>Privacy Policy</Link>
          <Link to="/terms" style={{ color: colors.textSecondary }}>Terms &amp; Conditions</Link>
          <Link to="/delete-account" style={{ color: colors.textSecondary }}>Delete Account</Link>
          <a href="mailto:support@stitchperfect.in" style={{ color: colors.textSecondary }}>Contact</a>
        </div>
        <div>© {new Date().getFullYear()} Stitch Perfect. All rights reserved.</div>
      </footer>
    </div>
  );
}
