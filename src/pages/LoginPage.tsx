import { useState } from 'react';
import { Form, Input, Button, Card, Typography, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { login, getAccessibleBoutiques } from '../api/auth';
import { loadPermissions } from '../permissions';
import { colors } from '../theme';

const { Title, Text } = Typography;

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values: { mobile: string; password: string }) => {
    setLoading(true);
    try {
      const data = await login(values.mobile, values.password);
      localStorage.setItem('token', data.token);
      localStorage.setItem('userUid', data.user.uid);
      localStorage.setItem('userName', data.user.name);

      // Resolve a boutique so multi-tenant order APIs work
      try {
        const boutiques = await getAccessibleBoutiques();
        if (boutiques.length === 0) {
          message.error('Your account has no boutique access. Contact your administrator.');
          localStorage.clear();
          return;
        }
        localStorage.setItem('boutiqueUid', boutiques[0].uid);
        localStorage.setItem('boutiqueName', boutiques[0].name);
        // Load this user's permissions for UI gating (backend still enforces access)
        await loadPermissions(boutiques[0].uid);
      } catch {
        // Boutique resolution is best-effort; legacy endpoints default to first boutique
      }

      navigate('/');
    } catch {
      message.error('Invalid mobile number or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: colors.backgroundLight }}>
      <Card style={{ width: 380, boxShadow: '0 2px 16px rgba(0,0,0,0.1)', borderRadius: 16 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            style={{
              width: 150,
              height: 150,
              margin: '0 auto -8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${colors.primaryLight}66 0%, transparent 70%)`,
            }}
          >
            <img src="/app_logo.png" alt="Nupur Designer Studio" style={{ width: 112, height: 112, objectFit: 'contain' }} />
          </div>
          <Title level={3} style={{ margin: 0, color: colors.primary }}>Nupur Designer Studio</Title>
          <Text type="secondary" style={{ display: 'block', marginTop: 12 }}>Login</Text>
        </div>
        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item name="mobile" label="Mobile Number" rules={[{ required: true, message: 'Enter mobile number' }]}>
            <Input size="large" placeholder="10-digit mobile number" />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Enter password' }]}>
            <Input.Password size="large" placeholder="Password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            Login
          </Button>
        </Form>
      </Card>
    </div>
  );
}
