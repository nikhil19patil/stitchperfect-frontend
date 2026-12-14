import { useEffect, useState } from 'react';
import { Modal, List, Button, Typography, Spin, Empty } from 'antd';
import { WhatsAppOutlined, MessageOutlined } from '@ant-design/icons';
import { getWhatsappTemplates } from '../api/auth';
import type { WhatsappTemplate } from '../api/auth';
import { openWhatsApp } from '../utils/whatsapp';
import { colors } from '../theme';

const { Text } = Typography;

interface Props {
  open: boolean;
  onClose: () => void;
  customerName: string;
  customerMobile: string;
  boutiqueName?: string | null;
}

/**
 * Pick a predefined WhatsApp message for a customer and open the chat with it pre-filled.
 * Mirrors the mobile app: templates come from Boutique Settings, and {customer}/{boutique}
 * are substituted here. "Write your own" opens the chat with no text. Unlike a file share,
 * wa.me carries text straight to the customer's number, so this goes direct.
 */
export default function WhatsAppMessagesModal({ open, onClose, customerName, customerMobile, boutiqueName }: Props) {
  const [templates, setTemplates] = useState<WhatsappTemplate[] | null>(null);

  useEffect(() => {
    if (!open) return;
    setTemplates(null);
    getWhatsappTemplates()
      .then(setTemplates)
      .catch(() => setTemplates([]));
  }, [open]);

  const fill = (body: string) =>
    body.replace(/\{customer\}/g, customerName).replace(/\{boutique\}/g, boutiqueName ?? '');

  const send = (body?: string) => {
    openWhatsApp(customerMobile, body ? fill(body) : undefined);
    onClose();
  };

  return (
    <Modal
      title="Send WhatsApp Message"
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      {/* Always available: open the chat and type freely, no template. */}
      <Button
        block
        icon={<MessageOutlined />}
        onClick={() => send()}
        style={{ marginBottom: 16, textAlign: 'left' }}
      >
        Write your own message
      </Button>

      {templates === null ? (
        <div style={{ textAlign: 'center', padding: 24 }}><Spin /></div>
      ) : templates.length === 0 ? (
        <Empty
          description="No message templates yet. Add them in Boutique Settings."
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <List
          dataSource={templates}
          rowKey="uid"
          renderItem={(t) => (
            <List.Item
              style={{ cursor: 'pointer' }}
              onClick={() => send(t.body)}
              actions={[
                <Button
                  key="send"
                  type="primary"
                  size="small"
                  icon={<WhatsAppOutlined />}
                  style={{ background: colors.whatsapp, borderColor: colors.whatsapp }}
                  onClick={(e) => { e.stopPropagation(); send(t.body); }}
                >
                  Send
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={t.title}
                description={
                  <Text type="secondary" style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>
                    {fill(t.body)}
                  </Text>
                }
              />
            </List.Item>
          )}
        />
      )}
    </Modal>
  );
}
