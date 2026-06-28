import { useEffect, useMemo, useState } from 'react';
import { Input, Card, Tag, Typography, Spin, Empty, Avatar, Button } from 'antd';
import { SearchOutlined, UserOutlined, PlusOutlined, EditOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { listCustomers } from '../api/customers';
import type { Customer } from '../api/customers';
import { colors } from '../theme';
import { can } from '../permissions';

const { Text } = Typography;

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    listCustomers()
      .then(setCustomers)
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.mobile ?? '').includes(q)
    );
  }, [customers, query]);

  return (
    <div style={{ padding: '0 16px', maxWidth: 600, margin: '0 auto' }}>
      <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')} style={{ marginBottom: 8, paddingLeft: 0 }}>
        Dashboard
      </Button>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <Input
          size="large"
          placeholder="Search by name or mobile…"
          prefix={<SearchOutlined style={{ color: colors.textSecondary }} />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          allowClear
          style={{ borderRadius: 12 }}
        />
        {can('users', 'add') && (
          <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => navigate('/customers/new')}>
            Add
          </Button>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}><Spin size="large" /></div>
      ) : filtered.length === 0 ? (
        <Empty description="No customers found" style={{ marginTop: 40 }} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((c) => (
            <Card key={c.uid} style={{ borderRadius: 12 }} styles={{ body: { padding: '12px 16px' } }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar icon={<UserOutlined />} style={{ background: colors.primary, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 15, color: colors.textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.name}
                  </div>
                  <Text type="secondary" style={{ fontSize: 13 }}>{c.mobile}</Text>
                </div>
                {c.status !== 'active' && <Tag color="default" style={{ borderRadius: 12 }}>{c.status}</Tag>}
                {can('users', 'edit') && (
                  <Button size="small" icon={<EditOutlined />} onClick={() => navigate(`/customers/${c.uid}/edit`)}>
                    Edit
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
