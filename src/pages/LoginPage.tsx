import { useState } from 'react'
import { Card, Form, Input, Button, Typography, Alert, Select } from 'antd'
import { UserOutlined, LockOutlined, ShopOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { login } from '../api/auth'
import { getAccessibleBoutiques } from '../api/boutiques'
import { useAuth } from '../context/AuthContext'
import type { Boutique } from '../types'

const { Title, Text } = Typography

export const LoginPage: React.FC = () => {
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const { setAuth } = useAuth()

  const [step, setStep] = useState<'credentials' | 'boutique'>('credentials')
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [pendingAuth, setPendingAuth] = useState<{ token: string; userUid: string; userName: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleCredentials = async (values: { mobile: string; password: string }) => {
    setError(null)
    setLoading(true)
    try {
      const resp = await login(values.mobile, values.password)

      // Temporarily store token so boutique fetch can authenticate
      localStorage.setItem('token', resp.token)
      localStorage.setItem('userUid', resp.user.uid)

      const list = await getAccessibleBoutiques()

      if (list.length === 0) {
        setError('Your account has no boutique access. Contact your administrator.')
        localStorage.clear()
        return
      }

      setPendingAuth({ token: resp.token, userUid: resp.user.uid, userName: resp.user.name })
      setBoutiques(list)

      if (list.length === 1) {
        // Auto-select the only boutique
        finalize(resp.token, resp.user.uid, resp.user.name, list[0])
      } else {
        setStep('boutique')
      }
    } catch (err: any) {
      const msg = err.response?.data?.message ?? err.message ?? 'Login failed'
      setError(msg)
      localStorage.clear()
    } finally {
      setLoading(false)
    }
  }

  const finalize = (token: string, userUid: string, userName: string, boutique: Boutique) => {
    setAuth({ token, userUid, userName, boutiqueUid: boutique.uid, boutiqueName: boutique.name })
    navigate('/', { replace: true })
  }

  const handleBoutiqueSelect = (values: { boutiqueUid: string }) => {
    if (!pendingAuth) return
    const boutique = boutiques.find((b) => b.uid === values.boutiqueUid)!
    finalize(pendingAuth.token, pendingAuth.userUid, pendingAuth.userName, boutique)
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      }}
    >
      <Card style={{ width: '100%', maxWidth: 400, boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={3} style={{ margin: 0 }}>NDS Admin</Title>
          <Text type="secondary">Nupur Designer Studio</Text>
        </div>

        {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}

        {step === 'credentials' ? (
          <Form form={form} layout="vertical" onFinish={handleCredentials}>
            <Form.Item name="mobile" rules={[{ required: true, message: 'Enter your mobile number' }]}>
              <Input prefix={<UserOutlined />} placeholder="Mobile number" size="large" />
            </Form.Item>
            <Form.Item name="password" rules={[{ required: true, message: 'Enter your password' }]}>
              <Input.Password prefix={<LockOutlined />} placeholder="Password" size="large" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large" loading={loading}>
              Sign In
            </Button>
          </Form>
        ) : (
          <Form layout="vertical" onFinish={handleBoutiqueSelect}>
            <div style={{ marginBottom: 16 }}>
              <Text>Welcome, <strong>{pendingAuth?.userName}</strong>. Select a boutique to continue:</Text>
            </div>
            <Form.Item name="boutiqueUid" rules={[{ required: true, message: 'Select a boutique' }]}>
              <Select
                size="large"
                placeholder="Select boutique"
                suffixIcon={<ShopOutlined />}
                options={boutiques.map((b) => ({ value: b.uid, label: b.name }))}
              />
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large">
              Continue
            </Button>
          </Form>
        )}
      </Card>
    </div>
  )
}
