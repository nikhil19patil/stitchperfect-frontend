import { Typography } from 'antd';
import PublicShell from '../components/PublicShell';
import { colors } from '../theme';

const { Title, Paragraph, Text } = Typography;

const LAST_UPDATED = '12 August 2026';

export default function TermsPage() {
  return (
    <PublicShell>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '40px 20px' }}>
        <Title level={2} style={{ color: colors.textPrimary }}>Terms &amp; Conditions</Title>
        <Text type="secondary">Last updated: {LAST_UPDATED}</Text>

        <Paragraph style={{ marginTop: 20 }}>
          These Terms &amp; Conditions (“Terms”) govern your use of the Stitch Perfect application
          and website (the “App”), operated by <Text strong>FreedoTrips</Text>. By creating
          an account or using the App, you agree to these Terms. If you do not agree, do not use
          the App.
        </Paragraph>

        <Title level={4}>1. The service</Title>
        <Paragraph>
          Stitch Perfect provides tools for tailoring businesses and boutiques to manage orders,
          measurements, customers, billing, staff work and related communications. We may add,
          change or remove features from time to time.
        </Paragraph>

        <Title level={4}>2. Accounts</Title>
        <Paragraph>
          You are responsible for keeping your login credentials confidential and for all activity
          under your account. You must provide accurate information and notify us of any
          unauthorised use. Accounts are intended for the Boutique and its authorised staff.
        </Paragraph>

        <Title level={4}>3. Your responsibility for customer data</Title>
        <Paragraph>
          Boutiques enter and control information about their own customers. You represent that you
          have the necessary rights and consents to collect and process that information (including
          contact details, measurements and photographs) and to send messages to your customers.
          You are responsible for using the App in compliance with applicable data-protection and
          messaging laws.
        </Paragraph>

        <Title level={4}>4. Acceptable use</Title>
        <Paragraph>
          You agree not to misuse the App, including by attempting to access other Boutiques' data,
          disrupting the service, reverse-engineering it, or using it for any unlawful purpose or to
          send unsolicited or unlawful messages.
        </Paragraph>

        <Title level={4}>5. Intellectual property</Title>
        <Paragraph>
          The App, its software, design and branding are owned by us or our licensors and are
          protected by law. These Terms do not grant you any rights in them except the limited right
          to use the App as intended. Content you enter (such as your customer data and logo)
          remains yours.
        </Paragraph>

        <Title level={4}>6. Availability</Title>
        <Paragraph>
          We aim to keep the App available and reliable but do not guarantee uninterrupted or
          error-free operation. The App is provided “as is” and “as available”, without warranties
          of any kind to the fullest extent permitted by law.
        </Paragraph>

        <Title level={4}>7. Limitation of liability</Title>
        <Paragraph>
          To the maximum extent permitted by law, we are not liable for any indirect, incidental or
          consequential damages, or for loss of data or profits, arising from your use of the App.
          You are responsible for keeping your own records where required.
        </Paragraph>

        <Title level={4}>8. Suspension and termination</Title>
        <Paragraph>
          We may suspend or terminate access if these Terms are breached or if required to protect
          the service or other users. You may stop using the App at any time; certain provisions
          survive termination.
        </Paragraph>

        <Title level={4}>9. Governing law</Title>
        <Paragraph>
          These Terms are governed by the laws of India, and the courts at{' '}
          <Text strong>Pune, Maharashtra</Text> shall have exclusive jurisdiction, unless otherwise
          required by applicable law.
        </Paragraph>

        <Title level={4}>10. Changes</Title>
        <Paragraph>
          We may update these Terms from time to time. The “Last updated” date above shows when they
          were last revised. Continued use of the App after changes means you accept the updated
          Terms.
        </Paragraph>

        <Title level={4}>11. Contact</Title>
        <Paragraph>
          Questions about these Terms can be sent to{' '}
          <a href="mailto:nikhil@freedotrips.com">nikhil@freedotrips.com</a>
          {''}.
        </Paragraph>
      </div>
    </PublicShell>
  );
}
