import { useState } from 'react';
import type { ReactNode } from 'react';
import { Layout as AntLayout, Button, Dropdown } from 'antd';
import { LogoutOutlined, UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { colors } from '../theme';
import { clearPermissions } from '../permissions';
import ChangePasswordModal from './ChangePasswordModal';

const { Header, Content } = AntLayout;

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const firstName = (localStorage.getItem('userName') || 'User').trim().split(/\s+/)[0];
  const [showChangePassword, setShowChangePassword] = useState(false);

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
            }}
          >
            <span
              style={{
                fontFamily: "'Allura', cursive",
                color: '#fff',
                fontSize: 32,
                lineHeight: 1,
              }}
            >
              Nupur
            </span>
            <span
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                color: '#fff',
                fontSize: 10,
                letterSpacing: 3,
                textTransform: 'uppercase',
                marginTop: 1,
              }}
            >
              Designer Studio
            </span>
          </div>
        </div>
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
      </Header>
      <Content style={{ padding: '16px 0' }}>{children}</Content>
      <ChangePasswordModal open={showChangePassword} onClose={() => setShowChangePassword(false)} />
    </AntLayout>
  );
}
