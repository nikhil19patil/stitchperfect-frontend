import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button, Typography, Row, Col, Card, Form, Input, Tag, message as antMessage,
} from 'antd';
import {
  ScissorOutlined, FileTextOutlined, TeamOutlined, BarChartOutlined,
  WhatsAppOutlined, ToolOutlined, CheckCircleFilled, GiftOutlined,
  PhoneOutlined, MailOutlined,
} from '@ant-design/icons';
import PublicShell from '../components/PublicShell';
import { colors } from '../theme';
import { signupBoutique } from '../api/auth';

const { Title, Paragraph, Text } = Typography;

// Where new sign-ups are told to reach us for activation.
const ACTIVATION_PHONE = '+91 88883 02858';
const ACTIVATION_EMAIL = 'nikhil@freedotrips.com';

const FEATURES = [
  { icon: <ScissorOutlined />, title: 'Orders & Measurements', desc: 'Record garment orders with detailed measurements and reference photos, all in one place.' },
  { icon: <FileTextOutlined />, title: 'Bills & Receipts', desc: 'Generate branded bills and order receipts as PDFs and share them with customers instantly.' },
  { icon: <TeamOutlined />, title: 'Customer Management', desc: 'Keep a searchable directory of customers, their contact details and order history.' },
  { icon: <ToolOutlined />, title: 'Work Tracking', desc: 'Log tailoring work per staff member and keep tabs on what is pending and done.' },
  { icon: <BarChartOutlined />, title: 'Reports & Revenue', desc: 'See what has been billed, top customers and monthly trends at a glance.' },
  { icon: <WhatsAppOutlined />, title: 'WhatsApp Messaging', desc: 'Send order-ready and thank-you messages to customers using your own templates.' },
];

const STEPS = [
  { n: 1, title: 'Create your boutique', desc: 'Fill in a few basic details and your boutique is set up instantly — you become its Admin.' },
  { n: 2, title: 'Add customers & orders', desc: 'Start recording customers, measurements and orders. Add your staff and assign what they can do.' },
  { n: 3, title: 'Bill, track & message', desc: 'Generate bills, track tailoring work, and message customers on WhatsApp — all from one place.' },
];

const PLANS = [
  { name: 'Monthly', price: '₹549', per: 'per month', highlight: false },
  { name: 'Quarterly', price: '₹1549', per: 'per 3 months', highlight: true, note: 'Most popular' },
  { name: 'Annual', price: '₹5999', per: 'per year', highlight: false, note: 'Best value' },
];

export default function SignupPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState<{ boutiqueName: string } | null>(null);

  const onFinish = async (values: {
    boutiqueName: string; ownerName: string; mobile: string; password: string; email?: string;
  }) => {
    setSubmitting(true);
    try {
      const res = await signupBoutique({
        boutiqueName: values.boutiqueName.trim(),
        ownerName: values.ownerName.trim(),
        mobile: values.mobile.trim(),
        password: values.password,
        email: values.email?.trim() || undefined,
      });
      // No auto-login: there's no mobile/email verification yet, so the boutique is created
      // inactive and we activate it manually after the person contacts us.
      setRegistered({ boutiqueName: res.boutiqueName });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      antMessage.error(e.response?.data?.message ?? 'Could not register your boutique. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (registered) {
    return (
      <PublicShell>
        <section style={{ padding: '72px 20px', minHeight: '60vh' }}>
          <div style={{ maxWidth: 520, margin: '0 auto' }}>
            <Card style={{ borderRadius: 14, textAlign: 'center' }} styles={{ body: { padding: 32 } }}>
              <CheckCircleFilled style={{ fontSize: 52, color: colors.primary, marginBottom: 16 }} />
              <Title level={3} style={{ marginBottom: 8 }}>You're almost there!</Title>
              <Paragraph style={{ color: colors.textSecondary, marginBottom: 24 }}>
                <Text strong>{registered.boutiqueName}</Text> has been registered. To keep everyone
                secure, we activate accounts manually. Please contact us and we'll switch on your
                boutique and start your <Text strong>14-day free trial</Text>.
              </Paragraph>

              <div
                style={{
                  background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 12,
                  padding: 20, textAlign: 'left', marginBottom: 24,
                }}
              >
                <Text strong style={{ display: 'block', marginBottom: 12 }}>Contact us to activate</Text>
                <Paragraph style={{ margin: '0 0 8px' }}>
                  <PhoneOutlined style={{ color: colors.primary, marginRight: 8 }} />
                  <a href={`tel:${ACTIVATION_PHONE.replace(/\s/g, '')}`}>{ACTIVATION_PHONE}</a>
                </Paragraph>
                <Paragraph style={{ margin: '0 0 8px' }}>
                  <WhatsAppOutlined style={{ color: '#25D366', marginRight: 8 }} />
                  <a
                    href={`https://wa.me/${ACTIVATION_PHONE.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Message us on WhatsApp
                  </a>
                </Paragraph>
                <Paragraph style={{ margin: 0 }}>
                  <MailOutlined style={{ color: colors.primary, marginRight: 8 }} />
                  <a href={`mailto:${ACTIVATION_EMAIL}`}>{ACTIVATION_EMAIL}</a>
                </Paragraph>
              </div>

              <Paragraph style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 20 }}>
                Once activated, sign in with the mobile number and password you just set.
              </Paragraph>
              <Button type="primary" size="large" onClick={() => navigate('/login')}>
                Go to login
              </Button>
            </Card>
          </div>
        </section>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      {/* Hero */}
      <section
        style={{
          background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryDark} 100%)`,
          color: '#fff', padding: '64px 20px', textAlign: 'center',
        }}
      >
        <Tag icon={<GiftOutlined />} color="gold" style={{ fontSize: 14, padding: '4px 12px', marginBottom: 16, borderRadius: 20 }}>
          14-day free trial on activation
        </Tag>
        <Title style={{ color: '#fff', marginBottom: 8, fontSize: 38 }}>Create your own boutique</Title>
        <Paragraph style={{ color: '#ffffffcc', fontSize: 18, maxWidth: 640, margin: '0 auto 28px' }}>
          Set up your tailoring &amp; boutique management in minutes — orders, measurements,
          billing, work tracking and customer messaging, all in one app.
        </Paragraph>
        <Button
          size="large"
          onClick={() => document.getElementById('signup-form')?.scrollIntoView({ behavior: 'smooth' })}
          style={{ background: '#fff', color: colors.primary, border: 'none', fontWeight: 600 }}
        >
          Register your boutique
        </Button>
      </section>

      {/* How it works */}
      <section style={{ maxWidth: 1040, margin: '0 auto', padding: '56px 20px 24px' }}>
        <Title level={3} style={{ textAlign: 'center', color: colors.textPrimary, marginBottom: 8 }}>
          How it works
        </Title>
        <Paragraph style={{ textAlign: 'center', color: colors.textSecondary, marginBottom: 36 }}>
          Up and running in three simple steps.
        </Paragraph>
        <Row gutter={[20, 20]}>
          {STEPS.map((s) => (
            <Col xs={24} md={8} key={s.n}>
              <Card style={{ height: '100%', borderRadius: 12 }} styles={{ body: { padding: 24 } }}>
                <div
                  style={{
                    width: 36, height: 36, borderRadius: '50%', background: colors.primary,
                    color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, marginBottom: 12,
                  }}
                >
                  {s.n}
                </div>
                <Text strong style={{ fontSize: 16, display: 'block', marginBottom: 6 }}>{s.title}</Text>
                <Text type="secondary" style={{ fontSize: 14 }}>{s.desc}</Text>
              </Card>
            </Col>
          ))}
        </Row>
      </section>

      {/* Features */}
      <section style={{ maxWidth: 1040, margin: '0 auto', padding: '24px 20px 56px' }}>
        <Title level={3} style={{ textAlign: 'center', color: colors.textPrimary, marginBottom: 8 }}>
          Everything your boutique runs on
        </Title>
        <Paragraph style={{ textAlign: 'center', color: colors.textSecondary, marginBottom: 36 }}>
          Built for tailors and designer boutiques to manage day-to-day work end to end.
        </Paragraph>
        <Row gutter={[20, 20]}>
          {FEATURES.map((f) => (
            <Col xs={24} sm={12} md={8} key={f.title}>
              <Card style={{ height: '100%', borderRadius: 12 }} styles={{ body: { padding: 22 } }}>
                <div style={{ fontSize: 28, color: colors.primary, marginBottom: 10 }}>{f.icon}</div>
                <Text strong style={{ fontSize: 16, display: 'block', marginBottom: 6 }}>{f.title}</Text>
                <Text type="secondary" style={{ fontSize: 14 }}>{f.desc}</Text>
              </Card>
            </Col>
          ))}
        </Row>
      </section>

      {/* Pricing */}
      <section style={{ background: '#fff', padding: '56px 20px' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <Title level={3} style={{ textAlign: 'center', color: colors.textPrimary, marginBottom: 8 }}>
            Simple pricing
          </Title>
          <Paragraph style={{ textAlign: 'center', color: colors.textSecondary, marginBottom: 8 }}>
            Start with a <Text strong>14-day free trial</Text>. After the trial, a subscription is
            required to keep adding and editing — your data stays viewable either way.
          </Paragraph>
          <Row gutter={[20, 20]} justify="center" style={{ marginTop: 28 }}>
            {PLANS.map((p) => (
              <Col xs={24} sm={12} md={8} key={p.name}>
                <Card
                  style={{
                    height: '100%', borderRadius: 14, textAlign: 'center',
                    border: p.highlight ? `2px solid ${colors.primary}` : undefined,
                    boxShadow: p.highlight ? '0 8px 24px rgba(0,0,0,0.08)' : undefined,
                  }}
                  styles={{ body: { padding: 28 } }}
                >
                  {p.note && (
                    <Tag color={p.highlight ? colors.primary : 'default'} style={{ marginBottom: 12, borderRadius: 12 }}>
                      {p.note}
                    </Tag>
                  )}
                  <Text strong style={{ fontSize: 18, display: 'block' }}>{p.name}</Text>
                  <div style={{ margin: '12px 0 4px' }}>
                    <Text style={{ fontSize: 34, fontWeight: 700, color: colors.primary }}>{p.price}</Text>
                  </div>
                  <Text type="secondary">{p.per}</Text>
                </Card>
              </Col>
            ))}
          </Row>
          <Paragraph style={{ textAlign: 'center', color: colors.textSecondary, marginTop: 20, fontSize: 13 }}>
            Payments are handled offline — after signing up, our team will help you activate a plan.
          </Paragraph>
        </div>
      </section>

      {/* Signup form */}
      <section id="signup-form" style={{ padding: '56px 20px' }}>
        <div style={{ maxWidth: 460, margin: '0 auto' }}>
          <Card style={{ borderRadius: 14 }} styles={{ body: { padding: 28 } }}>
            <Title level={3} style={{ textAlign: 'center', marginBottom: 4 }}>Register your boutique</Title>
            <Paragraph style={{ textAlign: 'center', color: colors.textSecondary, marginBottom: 8 }}>
              <CheckCircleFilled style={{ color: colors.primary }} /> We'll activate your account and start your 14-day free trial
            </Paragraph>
            <Form layout="vertical" onFinish={onFinish} requiredMark={false} disabled={submitting}>
              <Form.Item
                name="boutiqueName"
                label="Boutique name"
                rules={[{ required: true, message: 'Enter your boutique name' }]}
              >
                <Input size="large" placeholder="e.g. Nupur Designer Boutique" />
              </Form.Item>
              <Form.Item
                name="ownerName"
                label="Your name"
                rules={[{ required: true, message: 'Enter your name' }]}
              >
                <Input size="large" placeholder="Owner / Admin name" />
              </Form.Item>
              <Form.Item
                name="mobile"
                label="Mobile number"
                rules={[
                  { required: true, message: 'Enter your mobile number' },
                  { pattern: /^[6-9]\d{9}$/, message: 'Enter a valid 10-digit mobile number' },
                ]}
              >
                <Input size="large" placeholder="10-digit mobile" maxLength={10} inputMode="numeric" />
              </Form.Item>
              <Form.Item
                name="email"
                label="Email (optional)"
                rules={[{ type: 'email', message: 'Enter a valid email' }]}
              >
                <Input size="large" placeholder="you@example.com" />
              </Form.Item>
              <Form.Item
                name="password"
                label="Password"
                rules={[
                  { required: true, message: 'Set a password' },
                  { min: 6, message: 'Password must be at least 6 characters' },
                ]}
              >
                <Input.Password size="large" placeholder="Choose a password (min 6 characters)" />
              </Form.Item>
              <Button type="primary" size="large" htmlType="submit" block loading={submitting}>
                Register boutique
              </Button>
            </Form>
            <Paragraph style={{ textAlign: 'center', color: colors.textSecondary, marginTop: 16, marginBottom: 0 }}>
              Already have an account?{' '}
              <a onClick={() => navigate('/login')} style={{ cursor: 'pointer' }}>Log in</a>
            </Paragraph>
          </Card>
        </div>
      </section>
    </PublicShell>
  );
}
