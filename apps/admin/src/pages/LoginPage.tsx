import { useEffect, useState } from 'react'
import { Card, Form, Input, Button, Typography, Alert, Select } from 'antd'
import { UserOutlined, LockOutlined, ShopOutlined } from '@ant-design/icons'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { login } from '../api/auth'
import { getAdminBoutiques, getMyBoutiquesIncludingInactive } from '../api/boutiques'
import { useAuth } from '../context/AuthContext'
import type { Boutique } from '../types'

const { Title, Text } = Typography

export const LoginPage: React.FC = () => {
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const { setAuth } = useAuth()

  const [step, setStep] = useState<'credentials' | 'boutique'>('credentials')
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [pendingAuth, setPendingAuth] = useState<{ token: string; userUid: string; userName: string; isSuperAdmin: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Set by the API client when a request came back 401 (the token expired).
  const [searchParams, setSearchParams] = useSearchParams()
  const [sessionExpired, setSessionExpired] = useState(searchParams.get('expired') === '1')
  useEffect(() => {
    // Drop the flag from the URL so a refresh doesn't show the notice again.
    if (searchParams.has('expired')) setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  /** Distinguishes "your boutique is switched off" from "you are not an admin anywhere". */
  const explainNoAdminBoutique = async (): Promise<string> => {
    try {
      const all = (await getMyBoutiquesIncludingInactive()).filter((b) => b.uid)
      const disabled = all.filter((b) => b.status !== 'active')
      if (disabled.length > 0 && disabled.length === all.length) {
        const names = disabled.map((b) => b.name).join(', ')
        return `${names} ${disabled.length === 1 ? 'is' : 'are'} currently disabled, so you cannot sign in. Contact your administrator.`
      }
    } catch {
      // Fall through to the generic message.
    }
    return 'You do not have admin access to any boutique. Contact your administrator.'
  }

  const handleCredentials = async (values: { mobile: string; password: string }) => {
    setError(null)
    setLoading(true)
    try {
      const resp = await login(values.mobile, values.password)

      // Temporarily store token so boutique fetch can authenticate
      localStorage.setItem('token', resp.token)
      localStorage.setItem('userUid', resp.user.uid)

      const list = await getAdminBoutiques()

      if (list.length === 0) {
        // A disabled boutique is filtered out of the list exactly like no access at all,
        // so ask again including inactive ones to say which it actually is.
        setError(await explainNoAdminBoutique())
        localStorage.clear()
        return
      }

      const isSuperAdmin = resp.user.isSuperAdmin === true
      setPendingAuth({ token: resp.token, userUid: resp.user.uid, userName: resp.user.name, isSuperAdmin })
      setBoutiques(list)

      if (list.length === 1) {
        // Auto-select the only boutique
        finalize(resp.token, resp.user.uid, resp.user.name, isSuperAdmin, list[0])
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

  const finalize = (token: string, userUid: string, userName: string, isSuperAdmin: boolean, boutique: Boutique) => {
    setAuth({ token, userUid, userName, isSuperAdmin, boutiqueUid: boutique.uid, boutiqueName: boutique.name })
    navigate('/', { replace: true })
  }

  const handleBoutiqueSelect = (values: { boutiqueUid: string }) => {
    if (!pendingAuth) return
    const boutique = boutiques.find((b) => b.uid === values.boutiqueUid)!
    finalize(pendingAuth.token, pendingAuth.userUid, pendingAuth.userName, pendingAuth.isSuperAdmin, boutique)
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
          <Title level={3} style={{ margin: 0 }}>Stitch Perfect</Title>
          <Text type="secondary">Admin Console</Text>
        </div>

        {sessionExpired && !error && (
          <Alert
            message="Your session has expired. Please log in again."
            type="warning"
            showIcon
            closable
            onClose={() => setSessionExpired(false)}
            style={{ marginBottom: 16 }}
          />
        )}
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
