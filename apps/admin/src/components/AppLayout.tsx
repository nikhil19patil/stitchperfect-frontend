import { useEffect, useState } from 'react'
import { Layout, Menu, Button, Space, Typography, Tag, Drawer, Grid, Select } from 'antd'
import {
  SafetyCertificateOutlined,
  TeamOutlined,
  LogoutOutlined,
  ShopOutlined,
  MenuOutlined,
  ScissorOutlined,
  ColumnHeightOutlined,
  AppstoreAddOutlined,
  CrownOutlined,
  SettingOutlined,
  MobileOutlined,
} from '@ant-design/icons'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getAdminBoutiques, getCurrentBoutique } from '../api/boutiques'
import { SetYourNameModal } from './SetYourNameModal'
import type { Boutique } from '../types'

const { Sider, Header, Content } = Layout
const { Text } = Typography
const { useBreakpoint } = Grid

const SIDER_WIDTH = 220

export const AppLayout: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { auth, logout, switchBoutique } = useAuth()
  const screens = useBreakpoint()
  const isMobile = !screens.md
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  useEffect(() => {
    // The boutique's own logo replaces the default branding in the sidebar.
    getCurrentBoutique()
      .then((b) => setLogoUrl(b.logoUrl ?? null))
      .catch(() => setLogoUrl(null))
  }, [auth?.boutiqueUid])

  useEffect(() => {
    // Only boutiques this user can administer — see getAdminBoutiques.
    getAdminBoutiques()
      .then((list) => setBoutiques(list.filter((b) => b.uid)))
      .catch(() => setBoutiques([]))
  }, [])

  const menuItems = [
    {
      key: '/roles',
      icon: <SafetyCertificateOutlined />,
      label: 'Roles & Permissions',
    },
    {
      key: '/users',
      icon: <TeamOutlined />,
      label: 'User Role Assignment',
    },
    {
      key: '/work-types',
      icon: <ScissorOutlined />,
      label: 'Work Types',
    },
    {
      key: '/measurement-order',
      icon: <ColumnHeightOutlined />,
      label: 'Measurement Order',
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: 'Boutique Settings',
    },
    ...(auth?.isSuperAdmin
      ? [
          {
            key: '/boutiques',
            icon: <AppstoreAddOutlined />,
            label: 'Boutiques',
          },
          {
            key: '/super-admins',
            icon: <CrownOutlined />,
            label: 'Super Admins',
          },
          {
            key: '/app-version',
            icon: <MobileOutlined />,
            label: 'App Update',
          },
        ]
      : []),
  ]

  const selectedKey = menuItems.find((item) => location.pathname.startsWith(item.key))?.key ?? '/roles'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
    setDrawerOpen(false)
  }

  const sidebarContent = (
    <>
      <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        {logoUrl ? (
          /*
           * Transparent logos lose any dark parts of their artwork against this dark
           * sidebar. A soft halo lifts the logo off that background — it peaks behind the
           * artwork and fades to nothing before it reaches an edge, so there is no border
           * or visible box. Padding gives the gradient room to finish dissolving.
           */
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background:
                'radial-gradient(circle closest-side, rgba(255,255,255,0.88) 0%, ' +
                'rgba(255,255,255,0.72) 42%, rgba(255,255,255,0.38) 66%, ' +
                'rgba(255,255,255,0.12) 85%, rgba(255,255,255,0) 100%)',
              // Vertical padding sizes the circle here too — the radius follows the
              // shorter axis, and the stops run to 100% so the full radius is used.
              padding: '18px 20px',
              marginBottom: 6,
            }}
          >
            <img
              src={logoUrl}
              alt={auth?.boutiqueName ?? 'Boutique logo'}
              style={{ maxWidth: '100%', maxHeight: 52, objectFit: 'contain', display: 'block' }}
            />
          </div>
        ) : (
          // No logo uploaded — the boutique's name stands in for it. Centred to match the
          // logo it replaces, and the name line beneath it.
          <Text strong style={{ color: '#fff', fontSize: 16, display: 'block', lineHeight: 1.3, textAlign: 'center' }}>
            {auth?.boutiqueName || 'NDS Admin'}
          </Text>
        )}
        <div style={{ marginTop: 6, textAlign: 'center' }}>
          <Text style={{ color: '#aaa', fontSize: 24, lineHeight: 1.25 }}>{auth?.boutiqueName}</Text>
        </div>
      </div>
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[selectedKey]}
        items={menuItems}
        onClick={handleMenuClick}
        style={{ marginTop: 8 }}
      />
    </>
  )

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {isMobile ? (
        <Drawer
          placement="left"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          width={SIDER_WIDTH}
          styles={{ body: { padding: 0, background: '#001529' }, header: { display: 'none' } }}
        >
          {sidebarContent}
        </Drawer>
      ) : (
        <Sider width={SIDER_WIDTH} theme="dark" style={{ position: 'fixed', height: '100vh', left: 0 }}>
          {sidebarContent}
        </Sider>
      )}

      <Layout style={{ marginLeft: isMobile ? 0 : SIDER_WIDTH }}>
        <Header
          style={{
            background: '#fff',
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #f0f0f0',
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          {isMobile ? (
            <Button
              icon={<MenuOutlined />}
              onClick={() => setDrawerOpen(true)}
              type="text"
              style={{ fontSize: 18 }}
            />
          ) : (
            <div />
          )}
          <Space>
            {boutiques.length > 1 && (
              <Select
                size="small"
                value={auth?.boutiqueUid}
                style={{ minWidth: isMobile ? 140 : 200 }}
                suffixIcon={<ShopOutlined />}
                options={boutiques.map((b) => ({ value: b.uid, label: b.name }))}
                onChange={(uid) => {
                  const b = boutiques.find((x) => x.uid === uid)
                  if (b && b.uid !== auth?.boutiqueUid) switchBoutique(b)
                }}
              />
            )}
            {!isMobile && <Text type="secondary" style={{ fontSize: 13 }}>{auth?.userName || 'Your account'}</Text>}
            <Tag color={auth?.isSuperAdmin ? 'purple' : 'blue'}>
              {auth?.isSuperAdmin ? 'Super Admin' : 'Admin'}
            </Tag>
            <Button icon={<LogoutOutlined />} onClick={handleLogout} type="text" size="small">
              {!isMobile && 'Logout'}
            </Button>
          </Space>
        </Header>

        <Content style={{ padding: isMobile ? 12 : 24, background: '#f5f5f5', minHeight: 'calc(100vh - 64px)' }}>
          <Outlet />
        </Content>
        <SetYourNameModal />
      </Layout>
    </Layout>
  )
}
