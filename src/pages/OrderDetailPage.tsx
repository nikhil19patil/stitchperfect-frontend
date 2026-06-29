import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Button, Card, Tag, Typography, Spin, Empty, Collapse, Descriptions,
  Select, Popconfirm, App, Image, Dropdown,
} from 'antd';
import type { DescriptionsProps, CollapseProps, MenuProps } from 'antd';
import {
  PlusOutlined, EditOutlined, ArrowLeftOutlined, DeleteOutlined, MoreOutlined,
  WhatsAppOutlined, ShoppingOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getOrderDetails, getOrderStatuses, updateOrder, deleteOrder } from '../api/orders';
import type { OrderDetails, OrderItem, OrderStatus } from '../api/orders';
import { MEASUREMENT_MAPPINGS, FIELD_TO_API_KEY } from '../measurementMappings';
import { colors, statusColor, orderTypeColor } from '../theme';
import { openWhatsApp } from '../utils/whatsapp';
import { can } from '../permissions';
import MaterialsModal from '../components/MaterialsModal';

const { Title, Text } = Typography;

function buildMeasurementItems(item: OrderItem): DescriptionsProps['items'] {
  const typeName = item.orderType?.name ?? '';
  const fields = MEASUREMENT_MAPPINGS[typeName] ?? [];
  const m = item.measurement ?? {};

  return fields
    .map(([key, label]) => {
      const apiKey = FIELD_TO_API_KEY[key] ?? key;
      const val = m[apiKey];
      if (val === null || val === undefined) return null;
      return { key, label, children: `${val}"` };
    })
    .filter(Boolean) as DescriptionsProps['items'];
}

function MeasurementView({ item }: { item: OrderItem }) {
  const items = buildMeasurementItems(item);
  const hasMeasurements = items && items.length > 0;

  return (
    <>
      {hasMeasurements ? (
        <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered items={items} />
      ) : (
        !item.sleeves?.length && <Text type="secondary">No measurements recorded yet</Text>
      )}

      {item.sleeves && item.sleeves.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <Text strong>Sleeves</Text>
          <table style={{ width: '100%', marginTop: 4, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>#</th>
                <th style={thStyle}>Length"</th>
                <th style={thStyle}>Round"</th>
              </tr>
            </thead>
            <tbody>
              {item.sleeves.map((s, i) => (
                <tr key={i}>
                  <td style={tdStyle}>{i + 1}</td>
                  <td style={tdStyle}>{s.sleeveLength}</td>
                  <td style={tdStyle}>{s.sleeveRound}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {item.images && item.images.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <Text strong>Images</Text>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
            <Image.PreviewGroup>
              {item.images.map((img) => (
                <Image
                  key={img.uid}
                  src={img.imageUrl}
                  width={80}
                  height={80}
                  style={{ objectFit: 'cover', borderRadius: 8 }}
                />
              ))}
            </Image.PreviewGroup>
          </div>
        </div>
      )}
    </>
  );
}

const thStyle: React.CSSProperties = { padding: '4px 8px', background: '#f5f5f5', border: '1px solid #e8e8e8', textAlign: 'center', fontSize: 12 };
const tdStyle: React.CSSProperties = { padding: '4px 8px', border: '1px solid #e8e8e8', textAlign: 'center', fontSize: 13 };

export default function OrderDetailPage() {
  const { orderUid } = useParams<{ orderUid: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [materialsItem, setMaterialsItem] = useState<{ uid: string; label: string } | null>(null);

  const load = useCallback(() => {
    if (!orderUid) return;
    setLoading(true);
    getOrderDetails(orderUid)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderUid]);

  useEffect(() => {
    load();
    getOrderStatuses().then(setStatuses).catch(() => setStatuses([]));
  }, [load]);

  const handleStatusChange = async (statusUid: string) => {
    if (!order || !orderUid) return;
    setUpdatingStatus(true);
    try {
      await updateOrder(orderUid, {
        userUid: order.userUid,
        dueDate: order.dueDate ?? dayjs().add(1, 'month').format('YYYY-MM-DDTHH:mm:ss'),
        estimatedCost: order.estimatedCost,
        actualCost: order.actualCost,
        statusUid,
      });
      message.success('Status updated');
      load();
    } catch {
      message.error('Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!orderUid) return;
    setDeleting(true);
    try {
      await deleteOrder(orderUid);
      message.success('Order deleted');
      navigate('/orders');
    } catch {
      message.error('Failed to delete order');
      setDeleting(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  if (!order) return <Empty description="Order not found" style={{ marginTop: 60 }} />;

  const currentStatusUid = statuses.find((s) => s.status === order.statusName)?.uid;

  const collapseItems: CollapseProps['items'] = order.orderItems.map((item, idx) => {
    const tc = orderTypeColor(item.orderType?.name);
    return {
      key: item.uid,
      label: (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 8, paddingRight: 8 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
            <Tag style={{ background: tc.bg, color: tc.tint, border: 'none', fontWeight: 600, borderRadius: 8, flexShrink: 0, marginRight: 0 }}>
              {item.orderType?.name}
            </Tag>
            <Text
              type="secondary"
              style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}
            >
              {item.nickname || `Item ${idx + 1}`}
            </Text>
          </span>
          {(() => {
            const menuItems: MenuProps['items'] = [];
            if (can('materials', 'view')) {
              menuItems.push({
                key: 'materials',
                icon: <ShoppingOutlined />,
                label: 'Materials',
                onClick: () => setMaterialsItem({ uid: item.uid, label: item.orderType?.name ?? `Item ${idx + 1}` }),
              });
            }
            if (can('orders', 'edit')) {
              menuItems.push({
                key: 'edit',
                icon: <EditOutlined />,
                label: 'Edit',
                onClick: () => navigate(`/orders/${orderUid}/edit-item/${item.uid}`),
              });
            }
            if (menuItems.length === 0) return null;
            return (
              <span onClick={(e) => e.stopPropagation()} style={{ flexShrink: 0 }}>
                <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
                  <Button size="small" icon={<MoreOutlined />} />
                </Dropdown>
              </span>
            );
          })()}
        </div>
      ),
      children: (
        <>
          {item.comment && <div style={{ marginBottom: 10 }}><Text type="secondary">Note: {item.comment}</Text></div>}
          <MeasurementView item={item} />
        </>
      ),
    };
  });

  return (
    <div style={{ padding: '0 16px', maxWidth: 700, margin: '0 auto' }}>
      <Button icon={<ArrowLeftOutlined />} type="text" onClick={() => navigate('/orders')} style={{ marginBottom: 12, paddingLeft: 0 }}>
        Back
      </Button>

      <Card style={{ marginBottom: 16, borderRadius: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <Title level={4} style={{ margin: 0, color: colors.textPrimary }}>{order.customerName}</Title>
            {can('users', 'view') && <Text type="secondary">{order.customerMobile}</Text>}
            {order.dueDate && (
              <div style={{ marginTop: 4 }}>
                <Text type="secondary" style={{ fontSize: 13 }}>Due: {dayjs(order.dueDate).format('DD MMM YYYY')}</Text>
              </div>
            )}
          </div>
          <Tag color={statusColor(order.statusName)} style={{ borderRadius: 12, fontWeight: 500, textTransform: 'capitalize' }}>
            {order.statusName?.replace(/_/g, ' ')}
          </Tag>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          {can('orders', 'edit') && (
            <Select
              value={currentStatusUid}
              placeholder="Change status"
              loading={updatingStatus}
              onChange={handleStatusChange}
              style={{ minWidth: 170 }}
              options={statuses.map((s) => ({
                value: s.uid,
                label: s.status.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
              }))}
            />
          )}
          {can('users', 'view') && (
            <Button
              icon={<WhatsAppOutlined />}
              style={{ color: colors.whatsapp, borderColor: colors.whatsapp }}
              onClick={() => openWhatsApp(order.customerMobile)}
            >
              WhatsApp
            </Button>
          )}
          {can('orders', 'delete') && (
            <Popconfirm
              title="Delete this order?"
              description="This cannot be undone."
              okText="Delete"
              okButtonProps={{ danger: true }}
              onConfirm={handleDelete}
            >
              <Button danger icon={<DeleteOutlined />} loading={deleting}>Delete</Button>
            </Popconfirm>
          )}
        </div>
      </Card>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <Title level={5} style={{ margin: 0 }}>Order Items</Title>
        {can('orders', 'add') && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate(`/orders/${orderUid}/add-item`)}>
            Add Item
          </Button>
        )}
      </div>

      {order.orderItems.length === 0 ? (
        <Empty description="No items yet. Add the first one!" style={{ marginTop: 30 }} />
      ) : (
        <Collapse accordion items={collapseItems} />
      )}

      {materialsItem && (
        <MaterialsModal
          open={!!materialsItem}
          orderItemUid={materialsItem.uid}
          orderItemLabel={materialsItem.label}
          onClose={() => setMaterialsItem(null)}
        />
      )}

    </div>
  );
}
