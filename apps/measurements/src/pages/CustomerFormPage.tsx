import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Card, Form, Input, Select, Typography, Spin, App } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { listCustomers, createCustomer, updateCustomer } from '../api/customers';
import type { CustomerPayload } from '../api/customers';
import { colors } from '../theme';

const { Title } = Typography;

interface Props {
  mode: 'add' | 'edit';
}

export default function CustomerFormPage({ mode }: Props) {
  const { uid } = useParams<{ uid: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(mode === 'edit');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (mode !== 'edit' || !uid) return;
    listCustomers()
      .then((all) => {
        const c = all.find((x) => x.uid === uid);
        if (c) {
          form.setFieldsValue({
            name: c.name,
            mobile: c.mobile,
            email: c.email ?? '',
            alternate_mobile: c.alternate_mobile ?? '',
            address: c.address ?? '',
            reference: c.reference ?? '',
            status: c.status || 'active',
          });
        }
      })
      .catch(() => message.error('Failed to load customer'))
      .finally(() => setLoading(false));
  }, [mode, uid, form, message]);

  const onFinish = async (values: Record<string, string>) => {
    const payload: CustomerPayload = {
      name: values.name.trim(),
      mobile: values.mobile.trim(),
      email: (values.email ?? '').trim(),
      alternate_mobile: values.alternate_mobile?.trim() || null,
      address: values.address?.trim() || null,
      reference: values.reference?.trim() || null,
      status: values.status || 'active',
    };
    setSubmitting(true);
    try {
      if (mode === 'add') {
        await createCustomer(payload);
        message.success('Customer added');
      } else {
        await updateCustomer(uid!, payload);
        message.success('Customer updated');
      }
      navigate('/customers');
    } catch (err: any) {
      // The server explains cases the form cannot know about — e.g. this person also
      // belongs to another boutique, so their shared contact details are read-only here.
      message.error(err?.response?.data?.message ?? 'Failed to save customer');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;

  return (
    <div style={{ padding: '0 16px', maxWidth: 600, margin: '0 auto', paddingBottom: 60 }}>
      <Button icon={<ArrowLeftOutlined />} type="text" onClick={() => navigate('/customers')} style={{ marginBottom: 12, paddingLeft: 0 }}>
        Back
      </Button>
      <Title level={4} style={{ marginBottom: 20, color: colors.textPrimary }}>
        {mode === 'add' ? 'Add Customer' : 'Edit Customer'}
      </Title>

      <Card style={{ borderRadius: 12 }}>
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ status: 'active' }}>
          <Form.Item name="name" label="Full Name" rules={[{ required: true, message: 'Name is required' }, { min: 2, message: 'At least 2 characters' }]}>
            <Input size="large" placeholder="Full name" />
          </Form.Item>
          <Form.Item
            name="mobile"
            label="Mobile Number"
            rules={[
              { required: true, message: 'Mobile is required' },
              { pattern: /^\d{10}$/, message: 'Enter a valid 10-digit mobile number' },
            ]}
          >
            <Input size="large" placeholder="10-digit mobile number" maxLength={10} />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Invalid email' }]}>
            <Input size="large" placeholder="Email (optional)" />
          </Form.Item>
          <Form.Item name="alternate_mobile" label="Alternate Mobile">
            <Input size="large" placeholder="Alternate mobile (optional)" />
          </Form.Item>
          <Form.Item name="address" label="Address">
            <Input.TextArea rows={2} placeholder="Address (optional)" />
          </Form.Item>
          <Form.Item name="reference" label="Reference" rules={[{ max: 40, message: 'Max 40 characters' }]}>
            <Input size="large" placeholder="Reference (optional)" maxLength={40} />
          </Form.Item>
          <Form.Item name="status" label="Status">
            <Select
              size="large"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </Form.Item>
          <Button type="primary" size="large" block htmlType="submit" loading={submitting}>
            {mode === 'add' ? 'Add Customer' : 'Save Changes'}
          </Button>
        </Form>
      </Card>
    </div>
  );
}
