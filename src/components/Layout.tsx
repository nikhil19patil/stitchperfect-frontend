import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Layout as AntLayout, Button, Dropdown, Select } from 'antd';
import { LogoutOutlined, UserOutlined, LockOutlined, ShopOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { colors } from '../theme';
import { clearPermissions, loadPermissions } from '../permissions';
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
  // Branding for the boutique you are in: its logo, or its name when it has none.
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [brandName, setBrandName] = useState<string>(localStorage.getItem('boutiqueName') ?? '');

  useEffect(() => {
    // Fetched rather than read from storage: object-storage URLs expire and the
    // logo can change after login.
    getCurrentBoutique()
      .then((b) => {
        setLogoUrl(b.logoUrl ?? null);
        if (b.name) {
          setBrandName(b.name);
          localStorage.setItem('boutiqueName', b.name);
        }
        localStorage.setItem('boutiqueLogoUrl', b.logoUrl ?? '');
      })
      .catch(() => setLogoUrl(null));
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
              <img
                src={logoUrl}
                alt={brandName || 'Boutique logo'}
                style={{ height: 44, maxWidth: 200, objectFit: 'contain', display: 'block' }}
              />
            ) : (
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
                {brandName || 'Nupur Designer Studio'}
              </span>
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
      <Content style={{ padding: '16px 0' }}>{children}</Content>
      <ChangePasswordModal open={showChangePassword} onClose={() => setShowChangePassword(false)} />
      <SetYourNameModal />
    </AntLayout>
  );
}
