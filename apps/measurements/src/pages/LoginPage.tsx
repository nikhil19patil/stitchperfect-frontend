import { useEffect, useState } from 'react';
import { Form, Input, Button, Card, Typography, Alert, Select } from 'antd';
import { ShopOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { login, getAccessibleBoutiques, getMyBoutiquesIncludingInactive } from '../api/auth';
import type { Boutique } from '../api/auth';
import { loadPermissions } from '../permissions';
import { colors } from '../theme';
import PublicShell from '../components/PublicShell';

const { Title, Text } = Typography;

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // When the user belongs to more than one boutique, show a selection step.
  const [boutiques, setBoutiques] = useState<Boutique[] | null>(null);
  const navigate = useNavigate();

  // Set by the API client when a request came back 401 (the token expired).
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessionExpired, setSessionExpired] = useState(searchParams.get('expired') === '1');
  useEffect(() => {
    // Drop the flag from the URL so a refresh doesn't show the notice again.
    if (searchParams.has('expired')) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const finalize = async (boutique: Boutique) => {
    localStorage.setItem('boutiqueUid', boutique.uid);
    localStorage.setItem('boutiqueName', boutique.name);
    localStorage.setItem('boutiqueLogoUrl', boutique.logoUrl ?? '');
    // Load this user's permissions for UI gating (backend still enforces access)
    await loadPermissions(boutique.uid);
    navigate('/');
  };

  /**
   * Why sign-in stopped, shown as a banner on the card rather than a toast: this is a
   * dead end the person has to act on (call the boutique), not a passing notice, and a
   * toast that is missed leaves the screen looking like nothing happened at all.
   */
  const explainNoBoutique = async () => {
    try {
      const all = (await getMyBoutiquesIncludingInactive()).filter((b) => b.uid);
      if (all.length > 0) {
        const names = all.map((b) => b.name).join(', ');
        return all.length === 1
          ? `${names} is currently disabled, so you can't sign in. Please contact your boutique.`
          : `Your boutiques (${names}) are currently disabled, so you can't sign in. Please contact your boutique.`;
      }
    } catch {
      // Fall through to the generic message — we simply could not narrow it down.
    }
    return 'Your account is not linked to any boutique. Please contact your administrator.';
  };

  const onFinish = async (values: { mobile: string; password: string }) => {
    setLoading(true);
    setError(null);
    try {
      const data = await login(values.mobile, values.password);
      localStorage.setItem('token', data.token);
      localStorage.setItem('userUid', data.user.uid);
      localStorage.setItem('userName', data.user.name ?? '');

      // Resolve a boutique so multi-tenant order APIs work
      const list = (await getAccessibleBoutiques().catch(() => [])).filter((b) => b.uid);
      if (list.length === 0) {
        // Explained while still signed in — the lookup needs the token, so read the
        // reason before clearing the session.
        setError(await explainNoBoutique());
        localStorage.clear();
        return;
      }
      localStorage.setItem('boutiqueCount', String(list.length));
      if (list.length === 1) {
        await finalize(list[0]);
        return;
      }
      // Multiple boutiques — let the user pick
      setBoutiques(list);
    } catch (err: any) {
      // The server distinguishes a wrong password from a deactivated account; say which.
      setError(err?.response?.data?.message ?? 'Invalid mobile number or password.');
      localStorage.clear();
    } finally {
      setLoading(false);
    }
  };

  const onSelectBoutique = async (values: { boutiqueUid: string }) => {
    const boutique = boutiques?.find((b) => b.uid === values.boutiqueUid);
    if (!boutique) return;
    setLoading(true);
    try {
      await finalize(boutique);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicShell>
      <section
        style={{
          background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryDark} 100%)`,
          minHeight: 'calc(100vh - 150px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 20px',
        }}
      >
        <div style={{ width: '100%', maxWidth: 380 }}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/')}
            style={{ color: '#fff', paddingLeft: 0, marginBottom: 12 }}
          >
            Back to home
          </Button>
          <Card style={{ width: '100%', boxShadow: '0 10px 30px rgba(0,0,0,0.18)', borderRadius: 16 }}>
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
            <img src="/app_logo.png" alt="Stitch Perfect" style={{ width: 112, height: 112, objectFit: 'contain' }} />
          </div>
          <Title level={3} style={{ margin: 0, color: colors.primary }}>Stitch Perfect</Title>
          <Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
            {boutiques ? 'Select Boutique' : 'Login'}
          </Text>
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
        {error && (
          <Alert
            message={error}
            type="error"
            showIcon
            closable
            onClose={() => setError(null)}
            style={{ marginBottom: 16 }}
          />
        )}

        {boutiques ? (
          <Form layout="vertical" onFinish={onSelectBoutique}>
            <Form.Item
              name="boutiqueUid"
              label="You have access to multiple boutiques"
              rules={[{ required: true, message: 'Select a boutique' }]}
            >
              <Select
                size="large"
                placeholder="Select boutique"
                suffixIcon={<ShopOutlined />}
                options={boutiques.map((b) => ({ value: b.uid, label: b.name }))}
              />
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large" loading={loading}>
              Continue
            </Button>
          </Form>
        ) : (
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
        )}
          </Card>
        </div>
      </section>
    </PublicShell>
  );
}
