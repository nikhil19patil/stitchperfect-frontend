import { Typography } from 'antd';
import PublicShell from '../components/PublicShell';
import { colors } from '../theme';

const { Title, Paragraph, Text } = Typography;

const LAST_UPDATED = '12 August 2026';

export default function PrivacyPolicyPage() {
  return (
    <PublicShell>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '40px 20px' }}>
        <Title level={2} style={{ color: colors.textPrimary }}>Privacy Policy</Title>
        <Text type="secondary">Last updated: {LAST_UPDATED}</Text>

        <Paragraph style={{ marginTop: 20 }}>
          This Privacy Policy explains how Stitch Perfect (“we”, “us”, the “App”), operated by
          <Text strong> FreedoTrips </Text>, collects, uses and protects information when
          boutiques and their staff use our tailoring and boutique management application and
          website at stitchperfect.in and app.stitchperfect.in.
        </Paragraph>

        <Title level={4}>1. Who uses the App</Title>
        <Paragraph>
          The App is used by tailoring businesses and designer boutiques (“Boutiques”) and their
          staff to manage orders, measurements, billing and customers. Boutiques enter and control
          information about their own customers. In respect of that customer information, the
          Boutique is the data controller and Stitch Perfect acts as a processor on its behalf.
        </Paragraph>

        <Title level={4}>2. Information we collect</Title>
        <Paragraph>
          <ul>
            <li><Text strong>Account information</Text> — a staff member's name, mobile number and a securely hashed password used to sign in.</li>
            <li><Text strong>Customer information entered by Boutiques</Text> — customer name, mobile and alternate number, email, address and reference notes.</li>
            <li><Text strong>Order and measurement data</Text> — garment types, body measurements, order dates, prices, bills and receipts.</li>
            <li><Text strong>Images</Text> — reference photographs of garments and cloth that staff upload to an order, and a Boutique's logo.</li>
            <li><Text strong>Diagnostic data</Text> — the mobile app uses Google Firebase Crashlytics and Analytics to collect crash reports and basic, aggregated usage and device information so we can fix problems and improve the App.</li>
          </ul>
        </Paragraph>
        <Paragraph>
          We do not collect payment card details, and we do not track your location.
        </Paragraph>

        <Title level={4}>3. How we use information</Title>
        <Paragraph>
          <ul>
            <li>To provide the App's features — recording orders, measurements, generating bills and receipts, and managing customers and staff work.</li>
            <li>To authenticate users and keep each Boutique's data separated and secure.</li>
            <li>To let staff send order-related messages to their customers over WhatsApp (see below).</li>
            <li>To diagnose crashes and improve reliability and performance.</li>
          </ul>
        </Paragraph>

        <Title level={4}>4. Sharing and third parties</Title>
        <Paragraph>
          We do not sell your information. We share it only with service providers who help us run
          the App:
          <ul>
            <li><Text strong>Cloud hosting &amp; storage</Text> — order images and data are stored with our cloud infrastructure provider under access controls.</li>
            <li><Text strong>Google Firebase</Text> — crash reporting and analytics for the mobile app.</li>
            <li><Text strong>WhatsApp</Text> — when a staff member chooses to message a customer, the App opens WhatsApp with the customer's number and message. Sending is initiated by the staff member and is subject to WhatsApp's own privacy policy.</li>
          </ul>
          We may also disclose information where required by law.
        </Paragraph>

        <Title level={4}>5. Data storage and security</Title>
        <Paragraph>
          Sign-in tokens are stored securely on the device, and passwords are stored only as
          salted hashes. Data in transit is protected with HTTPS. We apply reasonable technical and
          organisational measures to protect information, though no method of transmission or
          storage is completely secure.
        </Paragraph>

        <Title level={4}>6. Data retention</Title>
        <Paragraph>
          We retain information for as long as a Boutique's account is active or as needed to
          provide the App. A Boutique may request correction or deletion of its data by contacting
          us; some information may be retained where required for legal or accounting purposes.
        </Paragraph>

        <Title level={4}>7. Your rights</Title>
        <Paragraph>
          Depending on your jurisdiction, you may have rights to access, correct or delete personal
          information. Because Boutiques control their customers' information, customer requests are
          normally directed to the relevant Boutique. To make a request to us, contact us using the
          details below.
        </Paragraph>

        <Title level={4}>8. Children's privacy</Title>
        <Paragraph>
          The App is intended for use by businesses and is not directed to children. We do not
          knowingly collect personal information from children.
        </Paragraph>

        <Title level={4}>9. Changes to this policy</Title>
        <Paragraph>
          We may update this Privacy Policy from time to time. The “Last updated” date above shows
          when it was last revised. Continued use of the App after changes means you accept the
          updated policy.
        </Paragraph>

        <Title level={4}>10. Contact us</Title>
        <Paragraph>
          For any questions about this Privacy Policy or your information, contact us at{' '}
          <a href="mailto:nikhil@freedotrips.com">nikhil@freedotrips.com</a>
          {''}, or by post at{' '}
          <Text strong>Ojasvi, Survey no 94, Ravet, Pune 412101</Text>.
        </Paragraph>
      </div>
    </PublicShell>
  );
}
