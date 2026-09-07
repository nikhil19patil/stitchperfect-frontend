import { useEffect, useState } from 'react';
import { Modal, Form, Input, Typography, message } from 'antd';
import { updateOwnProfile } from '../api/auth';

const { Text } = Typography;

/**
 * Accounts are always created by a boutique, and the name a boutique types is that
 * boutique's own label — not the person's name. So a new account has no name of its
 * own until the person sets one here, on their first sign-in.
 *
 * Not dismissable: without a name the app has nothing to greet them with.
 */
export default function SetYourNameModal() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    // Never prompt while a super admin is impersonating a boutique — the name isn't the
    // impersonated account's to set, and saving would rename the super admin's own profile.
    if (localStorage.getItem('impersonating') === '1') return;
    const name = (localStorage.getItem('userName') ?? '').trim();
    if (!name) setOpen(true);
  }, []);

  const submit = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      const res = await updateOwnProfile(values.name.trim());
      localStorage.setItem('userName', res?.name ?? values.name.trim());
      message.success('Thanks — welcome!');
      setOpen(false);
      // Reload so the header and anywhere else showing the name picks it up.
      window.location.reload();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err?.response?.data?.message ?? 'Could not save your name');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="What should we call you?"
      onOk={submit}
      confirmLoading={saving}
      okText="Save"
      closable={false}
      maskClosable={false}
      cancelButtonProps={{ style: { display: 'none' } }}
    >
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        Your account was set up by your boutique. Tell us your name — this is yours, and
        it is what you will see when you sign in.
      </Text>
      <Form form={form} layout="vertical">
        <Form.Item
          name="name"
          label="Your name"
          rules={[{ required: true, message: 'Please enter your name' }, { min: 2, message: 'At least 2 characters' }]}
        >
          <Input placeholder="e.g. Nikhil Patil" autoFocus />
        </Form.Item>
      </Form>
    </Modal>
  );
}
