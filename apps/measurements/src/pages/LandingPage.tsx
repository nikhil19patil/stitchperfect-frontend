import { useNavigate } from 'react-router-dom';
import { Button, Typography, Row, Col, Card } from 'antd';
import {
  ScissorOutlined, FileTextOutlined, TeamOutlined, BarChartOutlined,
  WhatsAppOutlined, ToolOutlined,
} from '@ant-design/icons';
import PublicShell from '../components/PublicShell';
import { colors } from '../theme';

const { Title, Paragraph, Text } = Typography;

const FEATURES = [
  { icon: <ScissorOutlined />, title: 'Orders & Measurements', desc: 'Record garment orders with detailed measurements and reference photos, all in one place.' },
  { icon: <FileTextOutlined />, title: 'Bills & Receipts', desc: 'Generate branded bills and order receipts as PDFs and share them with customers instantly.' },
  { icon: <TeamOutlined />, title: 'Customer Management', desc: 'Keep a searchable directory of customers, their contact details and order history.' },
  { icon: <ToolOutlined />, title: 'Work Tracking', desc: 'Log tailoring work per staff member and keep tabs on what is pending and done.' },
  { icon: <BarChartOutlined />, title: 'Reports & Revenue', desc: 'See what has been billed, top customers and monthly trends at a glance.' },
  { icon: <WhatsAppOutlined />, title: 'WhatsApp Messaging', desc: 'Send order-ready and thank-you messages to customers using your own templates.' },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <PublicShell>
      {/* Hero */}
      <section
        style={{
          background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryDark} 100%)`,
          color: '#fff', padding: '72px 20px', textAlign: 'center',
        }}
      >
        <img
          src="/app_logo.png"
          alt="Stitch Perfect"
          style={{ width: 88, height: 88, objectFit: 'contain', marginBottom: 20 }}
        />
        <Title style={{ color: '#fff', marginBottom: 8, fontSize: 40 }}>Stitch Perfect</Title>
        <Paragraph style={{ color: '#ffffffcc', fontSize: 18, maxWidth: 620, margin: '0 auto 28px' }}>
          Tailoring &amp; boutique management, simplified — orders, measurements, billing,
          work tracking and customer messaging in a single app.
        </Paragraph>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button size="large" onClick={() => navigate('/signup')}
            style={{ background: '#fff', color: colors.primary, border: 'none', fontWeight: 600 }}>
            Create your own boutique
          </Button>
          <Button size="large" ghost onClick={() => navigate('/login')}
            style={{ borderColor: '#fff', color: '#fff' }}>
            Login to your account
          </Button>
        </div>
        <div style={{ marginTop: 16 }}>
          <a href="https://play.google.com/store/apps/details?id=com.nupurdesignerboutique" target="_blank" rel="noreferrer">
            <Text style={{ color: '#ffffffcc', textDecoration: 'underline' }}>Get it on Google Play</Text>
          </a>
        </div>
      </section>

      {/* Features */}
      <section style={{ maxWidth: 1040, margin: '0 auto', padding: '56px 20px' }}>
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

      {/* Closing CTA */}
      <section style={{ background: '#fff', padding: '48px 20px', textAlign: 'center' }}>
        <Title level={4} style={{ color: colors.textPrimary, marginBottom: 8 }}>Ready to get started?</Title>
        <Paragraph style={{ color: colors.textSecondary, marginBottom: 20 }}>
          Create your own boutique with a free 14-day trial, or log in to your existing account.
        </Paragraph>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button type="primary" size="large" onClick={() => navigate('/signup')}>Create your own boutique</Button>
          <Button size="large" onClick={() => navigate('/login')}>Login</Button>
        </div>
      </section>
    </PublicShell>
  );
}
