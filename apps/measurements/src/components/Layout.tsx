import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Layout as AntLayout, Button, Dropdown, Select, Alert } from 'antd';
import { LogoutOutlined, UserOutlined, LockOutlined, ShopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { colors } from '../theme';
import { clearPermissions, loadPermissions, isSubscriptionActive, setSubscriptionActive } from '../permissions';
import { getAccessibleBoutiques, getCurrentBoutique } from '../api/auth';
import type { Boutique } from '../api/auth';
import ChangePasswordModal from './ChangePasswordModal';
import SetYourNameModal from './SetYourNameModal';

const { Header, Content } = AntLayout;

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const firstName = (localStorage.getItem('userName') || 'User').trim().split(/\s+/)[0];
  const [showChangePassword, setShowChangePassword] = useState(false);
  // Boutique switcher — only shown when the user belongs to more than one boutique.
  const [boutiques, setBoutiques] = useState<Boutique[]>([]);
  const currentBoutiqueUid = localStorage.getItem('boutiqueUid') ?? undefined;
  /**
   * Branding for the boutique you are in: its logo, or its name when it has none.
   *
   * Seeded from the last known value so the header paints correctly on the FIRST frame.
   * This layout remounts on every navigation (each route renders its own copy), so
   * starting empty meant the name flashed and was then replaced by the logo every single
   * time you moved between screens.
   *
   * Storage tells the three cases apart: a URL, '' for "this boutique has no logo", and
   * absent for "we have never looked".
   */
  const cachedLogo = localStorage.getItem('boutiqueLogoUrl');
  const [logoUrl, setLogoUrl] = useState<string | null>(cachedLogo || null);
  // False only before the very first fetch of a session — used to avoid showing the name
  // as a placeholder for a logo that is about to appear.
  const [brandingKnown, setBrandingKnown] = useState(cachedLogo !== null);
  const [brandName, setBrandName] = useState<string>(localStorage.getItem('boutiqueName') ?? '');
  // View-only when the boutique's subscription has lapsed.
  const [subExpired, setSubExpired] = useState(!isSubscriptionActive());
  const [subExpiryDate, setSubExpiryDate] = useState<string | null>(null);

  useEffect(() => {
    // Still refreshed in the background: object-storage URLs expire and the logo can
    // change after login. State is only touched when the value actually differs, so a
    // navigation with unchanged branding causes no re-render and no visible swap.
    getCurrentBoutique()
      .then((b) => {
        const next = b.logoUrl ?? null;
        setLogoUrl((prev) => (prev === next ? prev : next));
        if (b.name) {
          setBrandName((prev) => (prev === b.name ? prev : b.name));
          localStorage.setItem('boutiqueName', b.name);
        }
        localStorage.setItem('boutiqueLogoUrl', b.logoUrl ?? '');
        // Keep the subscription gate in sync so write controls hide when it lapses —
        // except while a super admin is impersonating, when full access is kept so they
        // can actually fix issues even on an expired/inactive boutique.
        const impersonating = localStorage.getItem('impersonating') === '1';
        const active = impersonating || b.subscriptionActive !== false;
        setSubscriptionActive(active);
        setSubExpired(!active);
        setSubExpiryDate(b.subscriptionExpiryDate ?? null);
      })
      .catch(() => {
        // Keep whatever is on screen — a failed refresh should not blank the header.
      })
      .finally(() => setBrandingKnown(true));
  }, [currentBoutiqueUid]);

  useEffect(() => {
    // Only bother fetching when login recorded multiple boutiques
    if (Number(localStorage.getItem('boutiqueCount') ?? '1') > 1) {
      getAccessibleBoutiques()
        .then((list) => setBoutiques(list.filter((b) => b.uid)))
        .catch(() => setBoutiques([]));
    }
  }, []);

  const switchBoutique = async (uid: string) => {
    const boutique = boutiques.find((b) => b.uid === uid);
    if (!boutique || boutique.uid === currentBoutiqueUid) return;
    localStorage.setItem('boutiqueUid', boutique.uid);
    localStorage.setItem('boutiqueName', boutique.name);
    localStorage.setItem('boutiqueLogoUrl', boutique.logoUrl ?? '');
    // Refresh permissions for the new boutique, then hard-reload so every page refetches
    await loadPermissions(boutique.uid);
    window.location.href = '/';
  };

  const logout = () => {
    clearPermissions();
    localStorage.clear();
    navigate('/login');
  };

  return (
    <AntLayout style={{ minHeight: '100vh', background: colors.backgroundLight }}>
      <Header
        style={{
          background: colors.primary,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0, flex: 1 }}>
          <div
            onClick={() => navigate('/')}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              lineHeight: 1,
              cursor: 'pointer',
              flexShrink: 0,
              maxWidth: 220,
            }}
          >
            {logoUrl ? (
              /*
               * Logos are usually transparent PNGs, so artwork close to the header's teal
               * disappeared into it. A soft halo lifts the logo off that background — it
               * peaks behind the artwork and fades to nothing before it reaches an edge,
               * so there is no border or visible box, just a lightening of the header.
               * Padding gives the gradient room to finish dissolving.
               */
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background:
                    'radial-gradient(circle closest-side, rgba(255,255,255,0.88) 0%, ' +
                    'rgba(255,255,255,0.72) 42%, rgba(255,255,255,0.38) 66%, ' +
                    'rgba(255,255,255,0.12) 85%, rgba(255,255,255,0) 100%)',
                  // The circle's radius is the shorter axis, so vertical padding is what
                  // sizes it — 12px fills the header's full height. Stops run to 100% so
                  // the whole radius is used and it still reaches zero exactly at the edge,
                  // never leaving the hard line we removed earlier.
                  padding: '12px 26px',
                }}
              >
                <img
                  src={logoUrl}
                  alt={brandName || 'Boutique logo'}
                  style={{ height: 40, maxWidth: 190, objectFit: 'contain', display: 'block' }}
                  // A stored URL can expire before the refresh lands. Fall back to the name
                  // rather than leaving a broken-image icon in the header.
                  onError={() => { setLogoUrl(null); setBrandingKnown(true); }}
                />
              </span>
            ) : brandingKnown ? (
              // No logo uploaded — the boutique's name stands in for it.
              <span
                style={{
                  fontFamily: "'Allura', cursive",
                  color: '#fff',
                  fontSize: 30,
                  lineHeight: 1.1,
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 220,
                }}
              >
                {brandName || 'Stitch Perfect'}
              </span>
            ) : (
              // First load of the session: we do not yet know whether there is a logo.
              // Hold the exact space it will occupy rather than showing the name and
              // swapping it out a moment later.
              <div style={{ height: 44, width: 44 }} aria-hidden />
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {boutiques.length > 1 && (
            <Select
              size="small"
              value={currentBoutiqueUid}
              style={{ minWidth: 150, maxWidth: 220 }}
              suffixIcon={<ShopOutlined />}
              options={boutiques.map((b) => ({ value: b.uid, label: b.name }))}
              onChange={switchBoutique}
            />
          )}
          <Dropdown
            menu={{
              items: [
                { key: 'password', icon: <LockOutlined />, label: 'Change Password', onClick: () => setShowChangePassword(true) },
                { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', onClick: logout },
              ],
            }}
          >
            <Button type="text" style={{ color: '#fff' }} icon={<UserOutlined />}>
              {firstName}
            </Button>
          </Dropdown>
        </div>
      </Header>
      {localStorage.getItem('impersonating') === '1' && (
        <Alert
          type="info"
          showIcon
          banner
          message={`Impersonating ${brandName || 'this boutique'} (admin) — you are viewing and acting as this boutique.`}
          action={
            <Button size="small" danger onClick={logout}>
              Exit impersonation
            </Button>
          }
        />
      )}
      {subExpired && (
        <Alert
          type="warning"
          showIcon
          banner
          message="Subscription expired — view only"
          description={
            subExpiryDate
              ? `This boutique's subscription lapsed on ${dayjs(subExpiryDate).format('DD MMM YYYY')}. You can view data, but adding, editing and deleting are disabled until it is renewed. Please contact your administrator.`
              : 'This boutique has no active subscription. You can view data, but adding, editing and deleting are disabled. Please contact your administrator.'
          }
        />
      )}
      <Content style={{ padding: '16px 0' }}>{children}</Content>
      <ChangePasswordModal open={showChangePassword} onClose={() => setShowChangePassword(false)} />
      <SetYourNameModal />
    </AntLayout>
  );
}
