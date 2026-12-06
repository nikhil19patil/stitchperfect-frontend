import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Row, Col, Typography, Spin, Empty, Collapse, Checkbox, Tag, App, Button } from 'antd';
import type { CollapseProps } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { getDashboard, updateMaterial } from '../api/dashboard';
import type { Dashboard, Material } from '../api/dashboard';
import { colors } from '../theme';
import { can } from '../permissions';

const { Title, Text } = Typography;

// Status card colors mirrored from the Android dashboard
const STATUS_CARD: { key: string; label: string; color: string }[] = [
  { key: 'not_started', label: 'Not Started', color: '#6B7280' },
  { key: 'in_progress', label: 'In Progress', color: '#F59E0B' },
  { key: 'on_hold', label: 'On Hold', color: '#8B5CF6' },
  { key: 'delivered', label: 'Delivered', color: '#10B981' },
  { key: 'completed', label: 'Completed', color: '#009688' },
];

// Navigation tile, mirroring the Android dashboard quick-action cards.
// Uses the same artwork copied from the Android app; falls back to an emoji
// for cards that have no drawable (e.g. Work).
function NavCard({ image, emoji, title, onClick }: { image?: string; emoji?: string; title: string; onClick: () => void }) {
  return (
    <Card
      hoverable
      onClick={onClick}
      style={{ borderRadius: 16, height: '100%', cursor: 'pointer' }}
      styles={{ body: { padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 } }}
    >
      {image ? (
        <img src={image} alt={title} style={{ width: 56, height: 56, objectFit: 'contain' }} />
      ) : (
        <div style={{ width: 56, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34 }}>
          {emoji}
        </div>
      )}
      <Text style={{ fontWeight: 600, color: '#1A1A1A', textAlign: 'center' }}>{title}</Text>
    </Card>
  );
}

function StatusBreakdown({ counts }: { counts: Record<string, number> }) {
  return (
    <Card style={{ borderRadius: 16, height: '100%' }} styles={{ body: { padding: 20 } }}>
      <Title level={5} style={{ margin: '0 0 16px', color: '#1A1A1A' }}>Order Status</Title>
      <Row gutter={[12, 12]}>
        {STATUS_CARD.map((s) => (
          <Col key={s.key} xs={12} sm={6} md={6} lg={6}>
            <div
              style={{
                background: s.color,
                borderRadius: 12,
                padding: 16,
                minHeight: 92,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 700 }}>{counts[s.key] ?? 0}</div>
              <div style={{ fontSize: 14, fontWeight: 500, textAlign: 'center' }}>{s.label}</div>
            </div>
          </Col>
        ))}
      </Row>
    </Card>
  );
}

function MaterialRow({
  material,
  onToggle,
  busy,
}: {
  material: Material;
  onToggle: (m: Material, next: boolean) => void;
  busy: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 0',
        borderBottom: '1px solid #f0f0f0',
        gap: 12,
      }}
    >
      <Checkbox
        checked={material.isPurchased}
        disabled={busy || !can('materials', 'edit')}
        onChange={(e) => onToggle(material, e.target.checked)}
      >
        <span style={{ textDecoration: material.isPurchased ? 'line-through' : 'none', color: material.isPurchased ? '#9CA3AF' : '#1A1A1A' }}>
          {material.description}
        </span>
      </Checkbox>
      {material.amount != null && (
        <Text style={{ color: colors.primary, fontWeight: 600, whiteSpace: 'nowrap' }}>₹{material.amount}</Text>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await getDashboard());
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (m: Material, next: boolean) => {
    setBusyId(m.id);
    try {
      await updateMaterial(m.id, {
        orderItemUid: m.orderItemUid,
        description: m.description,
        amount: m.amount,
        isPurchased: next,
      });
      message.success(next ? 'Marked as purchased' : 'Marked as not purchased');
      await load();
    } catch {
      message.error('Failed to update material');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  if (!data) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <Empty description="Failed to load dashboard" />
        <Button icon={<ReloadOutlined />} onClick={load} style={{ marginTop: 16 }}>Retry</Button>
      </div>
    );
  }

  const materialCollapseItems: CollapseProps['items'] = data.unpurchasedMaterialsByOrder.map((order) => ({
    key: order.orderUid,
    label: <Text strong>{order.userName || 'Unknown'}</Text>,
    children: (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {order.orderItems.map((item) => (
          <div key={item.orderItemUid}>
            <Tag color="purple" style={{ borderRadius: 8, marginBottom: 4 }}>{item.orderTypeName || 'Item'}</Tag>
            {item.materials.map((m) => (
              <MaterialRow key={m.id} material={m} onToggle={handleToggle} busy={busyId === m.id} />
            ))}
          </div>
        ))}
      </div>
    ),
  }));

  return (
    <div style={{ padding: '0 16px', maxWidth: 1200, margin: '0 auto' }}>
      <Title level={4} style={{ margin: '0 0 16px', color: '#1A1A1A' }}>Dashboard</Title>

      {/* Navigation cards (mobile-style quick actions) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {can('orders', 'view') && (
          <Col xs={can('orders', 'add') ? 16 : 24} sm={can('orders', 'add') ? 8 : 12} md={6} lg={5}>
            <NavCard image="/dashboard/orders.webp" title="Orders" onClick={() => navigate('/orders')} />
          </Col>
        )}
        {can('orders', 'add') && (
          <Col xs={8} sm={4} md={6} lg={3}>
            <NavCard image="/dashboard/new_order.webp" title="Add Order" onClick={() => navigate('/orders/new')} />
          </Col>
        )}
        {can('users', 'view') && (
          <Col xs={can('users', 'add') ? 16 : 24} sm={can('users', 'add') ? 8 : 12} md={6} lg={5}>
            <NavCard image="/dashboard/customers.webp" title="Customers" onClick={() => navigate('/customers')} />
          </Col>
        )}
        {can('users', 'add') && (
          <Col xs={8} sm={4} md={6} lg={3}>
            <NavCard image="/dashboard/new_customer.webp" title="Add Customer" onClick={() => navigate('/customers/new')} />
          </Col>
        )}
        {can('work', 'view') && (
          <Col xs={24} sm={12} md={6} lg={5}>
            <NavCard emoji="🧵" title="Work" onClick={() => navigate('/work')} />
          </Col>
        )}
        {can('reports', 'view') && (
          <Col xs={24} sm={12} md={6} lg={5}>
            <NavCard emoji="📊" title="Reports" onClick={() => navigate('/reports')} />
          </Col>
        )}
        {can('expenses', 'view') && (
          <Col xs={24} sm={12} md={6} lg={5}>
            <NavCard emoji="🧾" title="Expenses" onClick={() => navigate('/expenses')} />
          </Col>
        )}
        {can('schedule', 'view') && (
          <Col xs={24} sm={12} md={6} lg={5}>
            <NavCard emoji="📅" title="Schedule" onClick={() => navigate('/schedule')} />
          </Col>
        )}
        {can('gallery', 'view') && (
          <Col xs={24} sm={12} md={6} lg={5}>
            <NavCard emoji="🖼️" title="Gallery" onClick={() => navigate('/gallery')} />
          </Col>
        )}
      </Row>

      {/* Upcoming Deliveries: at-a-glance workload, links to the full schedule. */}
      {can('schedule', 'view') && (() => {
        const ds = data.deliverySummary ?? { overdue: 0, dueThisWeek: 0, noDueDate: 0 };
        const tiles = [
          { label: 'Overdue', value: ds.overdue, color: '#ef4444' },
          { label: 'Due this week', value: ds.dueThisWeek, color: '#f59e0b' },
          { label: 'No due date', value: ds.noDueDate, color: '#6b7280' },
        ];
        return (
          <Card
            hoverable
            onClick={() => navigate('/schedule')}
            style={{ borderRadius: 16, marginBottom: 16 }}
            styles={{ body: { padding: 20 } }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Title level={5} style={{ margin: 0, color: '#1A1A1A' }}>📦 Upcoming Deliveries</Title>
              <Text type="secondary" style={{ fontSize: 12 }}>View schedule →</Text>
            </div>
            <Row gutter={16}>
              {tiles.map((t) => (
                <Col xs={8} key={t.label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: t.value > 0 ? t.color : '#bbb' }}>{t.value}</div>
                  <Text type="secondary" style={{ fontSize: 12 }}>{t.label}</Text>
                </Col>
              ))}
            </Row>
          </Card>
        );
      })()}

      {/* Order status breakdown */}
      <div style={{ marginBottom: 16 }}>
        <StatusBreakdown counts={data.orderCountsByStatus} />
      </div>

      {/* Materials Required: full width */}
      <Card style={{ borderRadius: 16 }} styles={{ body: { padding: 20 } }}>
        <Title level={5} style={{ margin: '0 0 12px', color: '#1A1A1A' }}>Materials Required</Title>
        {data.unpurchasedMaterialsByOrder.length === 0 ? (
          <Empty description="No pending materials" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <Collapse
            defaultActiveKey={data.unpurchasedMaterialsByOrder.map((o) => o.orderUid)}
            items={materialCollapseItems}
          />
        )}
      </Card>
    </div>
  );
}
