import { Typography } from 'antd';
import PublicShell from '../components/PublicShell';
import { colors } from '../theme';

const { Title, Paragraph, Text } = Typography;

const LAST_UPDATED = '15 August 2026';

/**
 * Account & data deletion page — the "Delete account URL" required on the Play Store
 * listing. Explains how to request deletion, what is removed, and what is retained.
 */
export default function DeleteAccountPage() {
  return (
    <PublicShell>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '40px 20px' }}>
        <Title level={2} style={{ color: colors.textPrimary }}>Delete Your Account</Title>
        <Text type="secondary">Last updated: {LAST_UPDATED}</Text>

        <Paragraph style={{ marginTop: 20 }}>
          This page explains how to request deletion of your <Text strong>Stitch Perfect</Text>{' '}
          account (operated by <Text strong>FreedoTrips</Text>) and the personal data associated
          with it.
        </Paragraph>

        <Title level={4}>How to request deletion</Title>
        <Paragraph>
          Send an email to{' '}
          <a href="mailto:nikhil@freedotrips.com?subject=Delete%20my%20Stitch%20Perfect%20account">
            nikhil@freedotrips.com
          </a>{' '}
          with the subject <Text strong>“Delete my Stitch Perfect account”</Text>, and include the{' '}
          <Text strong>mobile number registered on your account</Text> so we can verify the request.
        </Paragraph>
        <Paragraph>
          We verify the request against your registered mobile number and confirm by reply before
          any data is removed. Requests are actioned within <Text strong>30 days</Text>.
        </Paragraph>

        <Title level={4}>Who the account belongs to</Title>
        <Paragraph>
          Stitch Perfect is used by tailoring businesses and boutiques. A boutique controls the
          information about its own customers and staff:
          <ul>
            <li>
              <Text strong>Boutique owner / admin</Text> — deleting your account deletes your
              boutique and all data belonging to it, including its customers, orders, measurements,
              images, bills and staff members' access.
            </li>
            <li>
              <Text strong>Staff or customer of a boutique</Text> — your request is directed to the
              boutique that holds your records, since it is the controller of that data. We will help
              coordinate the deletion.
            </li>
          </ul>
        </Paragraph>

        <Title level={4}>What data is deleted</Title>
        <Paragraph>
          On a verified request, we delete the personal data held for the account, including:
          <ul>
            <li>Account details — name, mobile number, email, address and login credentials.</li>
            <li>Customer records the account holds — names, contacts, addresses and reference notes.</li>
            <li>Orders, measurements and any uploaded reference images and logo.</li>
            <li>WhatsApp message templates and other settings created under the account.</li>
          </ul>
        </Paragraph>

        <Title level={4}>What is kept, and for how long</Title>
        <Paragraph>
          We may retain a limited amount of information where the law requires it — for example,
          records connected to issued bills for tax and accounting purposes — for the period required
          by applicable law, after which it is deleted. Residual copies in encrypted backups are
          purged within <Text strong>90 days</Text> of deletion.
        </Paragraph>
        <Paragraph type="secondary" style={{ fontSize: 13 }}>
          Note: retention periods for tax/accounting records are set by applicable law; confirm the
          exact period with your accountant or legal adviser.
        </Paragraph>

        <Title level={4}>Contact</Title>
        <Paragraph>
          Questions about deleting your account or data can be sent to{' '}
          <a href="mailto:nikhil@freedotrips.com">nikhil@freedotrips.com</a>, or by post at{' '}
          <Text strong>Ojasvi, Survey no 94, Ravet, Pune 412101</Text>.
        </Paragraph>
      </div>
    </PublicShell>
  );
}
