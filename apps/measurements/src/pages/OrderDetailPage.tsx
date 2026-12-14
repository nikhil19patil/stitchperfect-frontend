import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Button, Card, Tag, Typography, Spin, Empty, Collapse, Descriptions,
  Select, Popconfirm, App, Image, Dropdown,
} from 'antd';
import type { DescriptionsProps, CollapseProps, MenuProps } from 'antd';
import {
  PlusOutlined, EditOutlined, ArrowLeftOutlined, DeleteOutlined, MoreOutlined,
  WhatsAppOutlined, ShoppingOutlined, FileTextOutlined, DownloadOutlined, ShareAltOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getOrderDetails, getOrderStatuses, updateOrder, deleteOrder } from '../api/orders';
import type { OrderDetails, OrderItem, OrderStatus } from '../api/orders';
import { getBillsForOrder, deleteBill } from '../api/bills';
import type { Bill } from '../api/bills';
import { FIELD_TO_API_KEY, mergeOrder } from '../measurementMappings';
import { useMeasurementOrderMap } from '../api/measurementSettings';
import { colors, statusColor, orderTypeColor } from '../theme';
import WhatsAppMessagesModal from '../components/WhatsAppMessagesModal';
import { can, isSelfOnly } from '../permissions';
import MaterialsModal from '../components/MaterialsModal';
import BillFormModal from '../components/BillFormModal';
import EditOrderModal from '../components/EditOrderModal';
import type { BillOrderItem } from '../components/BillFormModal';
import { generateBillPdf, shareBillPdf, downloadBillPdf, canShareFiles } from '../utils/billPdf';
import { generateReceiptPdf, shareReceiptPdf, downloadReceiptPdf } from '../utils/receiptPdf';
import { getCurrentBoutique } from '../api/auth';

const { Title, Text } = Typography;

function buildMeasurementItems(
  item: OrderItem,
  orderMap: Record<string, string[]>,
): DescriptionsProps['items'] {
  const typeName = item.orderType?.name ?? '';
  const fields = mergeOrder(typeName, orderMap[item.orderType?.uid ?? ''] ?? []);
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

function MeasurementView({ item, orderMap }: { item: OrderItem; orderMap: Record<string, string[]> }) {
  const items = buildMeasurementItems(item, orderMap);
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
  const measurementOrderMap = useMeasurementOrderMap();

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [materialsItem, setMaterialsItem] = useState<{ uid: string; label: string } | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [billModal, setBillModal] = useState<{ mode: 'create' | 'edit'; bill?: Bill } | null>(null);
  const [sharingBillUid, setSharingBillUid] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const selfOnly = isSelfOnly();
  // Sending is offered only when the browser can actually attach the file, and only to
  // staff — a customer has nobody to send their own bill to.
  const canSend = !selfOnly && canShareFiles();

  const loadBills = useCallback(() => {
    if (!orderUid || !can('bills', 'view')) return;
    getBillsForOrder(orderUid).then(setBills).catch(() => setBills([]));
  }, [orderUid]);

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
    loadBills();
    getOrderStatuses().then(setStatuses).catch(() => setStatuses([]));
  }, [load, loadBills]);

  const handleStatusChange = async (statusUid: string) => {
    if (!order || !orderUid) return;
    setUpdatingStatus(true);
    try {
      await updateOrder(orderUid, {
        userUid: order.userUid,
        dueDate: order.dueDate ?? dayjs().add(1, 'month').format('YYYY-MM-DDTHH:mm:ss'),
        estimatedCost: order.estimatedCost,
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

  const handleDeleteBill = async (uid: string) => {
    try {
      await deleteBill(uid);
      message.success('Bill deleted');
      loadBills();
    } catch {
      message.error('Failed to delete bill');
    }
  };

  // Fetched fresh each time: object-storage URLs expire and the logo can change.
  // Falls back to what login stored, and the generator falls back to the name.
  const currentBoutiqueBranding = async (): Promise<{
    logoUrl: string | null;
    boutiqueName: string | null;
    instagramHandle: string | null;
    address: string | null;
    contactNumber: string | null;
  }> => {
    try {
      const b = await getCurrentBoutique();
      return {
        logoUrl: b.logoUrl ?? null,
        boutiqueName: b.name,
        instagramHandle: b.instagramHandle ?? null,
        address: b.address ?? null,
        contactNumber: b.contactNumber ?? null,
      };
    } catch {
      return {
        logoUrl: localStorage.getItem('boutiqueLogoUrl') || null,
        boutiqueName: localStorage.getItem('boutiqueName'),
        instagramHandle: null,
        address: null,
        contactNumber: null,
      };
    }
  };

  /**
   * Generate the order receipt and hand it straight to the share sheet, falling back to
   * a download where the browser cannot attach files — the same rule the bill follows.
   */
  const handleReceipt = async () => {
    if (!order) return;
    setReceiptBusy(true);
    try {
      const branding = await currentBoutiqueBranding();
      const blob = await generateReceiptPdf(order, branding);
      const shared = canShareFiles() && (await shareReceiptPdf(blob, order, branding.boutiqueName));
      if (!shared) downloadReceiptPdf(blob, order);
    } catch {
      message.error('Failed to generate receipt');
    } finally {
      setReceiptBusy(false);
    }
  };

  /**
   * Staff send the bill on to the customer; a customer looking at their own bill just
   * wants a copy. Sending only ever means the OS share sheet, which attaches the real
   * PDF — where the browser can't do that, the bill is saved instead, because a WhatsApp
   * link can only carry text and would arrive with nothing attached.
   */
  const handleShareBill = async (bill: Bill) => {
    if (!order) return;
    setSharingBillUid(bill.uid);
    try {
      const branding = await currentBoutiqueBranding();
      const blob = await generateBillPdf(bill, {
        customerName: order.customerName,
        customerMobile: can('users', 'view') ? order.customerMobile : undefined,
        orderDate: order.dueDate,
        ...branding,
      });
      const shared = canSend && (await shareBillPdf(blob, bill, branding.boutiqueName));
      if (!shared) downloadBillPdf(blob, bill);
    } catch {
      message.error('Failed to generate bill PDF');
    } finally {
      setSharingBillUid(null);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  if (!order) return <Empty description="Order not found" style={{ marginTop: 60 }} />;

  const currentStatusUid = statuses.find((s) => s.status === order.statusName)?.uid;

  // Billing helpers — bills show the order type only (no order-item nickname/comment)
  const billOrderItems: BillOrderItem[] = order.orderItems.map((it, idx) => ({
    uid: it.uid,
    label: it.orderType?.name ?? `Item ${idx + 1}`,
  }));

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
          <MeasurementView item={item} orderMap={measurementOrderMap} />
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
            {/* The estimate is the order's own figure; what it earned lives on its bills. */}
            <div style={{ marginTop: 6, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <Text style={{ fontSize: 13 }}>
                <Text type="secondary" style={{ fontSize: 13 }}>Estimated: </Text>
                ₹{order.estimatedCost.toLocaleString('en-IN')}
              </Text>
            </div>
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
          {/* The dropdown above is the shortcut for progress alone; this opens the full
              editor — dates and costs included — matching the mobile app. */}
          {can('orders', 'edit') && (
            <Button icon={<EditOutlined />} onClick={() => setEditOpen(true)}>
              Edit Details
            </Button>
          )}
          {/* The acknowledgement a customer gets when they hand work in — what was
              received, what will be stitched, and the estimate. Not a bill. Gated like
              bills, so only billing-access staff (not customers) can generate it. */}
          {!selfOnly && can('bills', 'view') && (
            <Button
              icon={<FileTextOutlined />}
              loading={receiptBusy}
              onClick={handleReceipt}
            >
              Receipt
            </Button>
          )}
          {can('users', 'view') && (
            <Button
              icon={<WhatsAppOutlined />}
              style={{ color: colors.whatsapp, borderColor: colors.whatsapp }}
              onClick={() => setWhatsappOpen(true)}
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

      {/* ---- Bills ---- */}
      {can('bills', 'view') && (
        <div style={{ marginTop: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Title level={5} style={{ margin: 0 }}>Bills</Title>
            {can('bills', 'add') && order.orderItems.length > 0 && (
              <Button
                type="primary"
                icon={<FileTextOutlined />}
                onClick={() => setBillModal({ mode: 'create' })}
              >
                Generate Bill
              </Button>
            )}
          </div>

          {bills.length === 0 ? (
            <Empty description="No bills yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {bills.map((bill) => (
                <Card key={bill.uid} style={{ borderRadius: 12 }} styles={{ body: { padding: 14 } }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div>
                      <Text strong style={{ fontSize: 15 }}>Bill #{bill.billNumber}</Text>
                      <Text type="secondary" style={{ fontSize: 12, marginLeft: 10 }}>
                        {dayjs(bill.createdAt).format('DD MMM YYYY')}
                      </Text>
                    </div>
                    <Text strong style={{ fontSize: 16, color: colors.primary }}>
                      ₹{bill.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                  </div>

                  <div style={{ marginTop: 8 }}>
                    {bill.items.map((it) => (
                      <div key={it.uid} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: colors.textSecondary, padding: '2px 0' }}>
                        <span>
                          {it.name}
                          {it.remark ? ` — ${it.remark}` : ''}
                        </span>
                        <span>₹{it.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                    <Button
                      size="small"
                      icon={canSend ? <ShareAltOutlined /> : <DownloadOutlined />}
                      loading={sharingBillUid === bill.uid}
                      onClick={() => handleShareBill(bill)}
                    >
                      {canSend ? 'Send' : 'Download'}
                    </Button>
                    {can('bills', 'edit') && (
                      <Button size="small" icon={<EditOutlined />} onClick={() => setBillModal({ mode: 'edit', bill })}>
                        Edit
                      </Button>
                    )}
                    {can('bills', 'delete') && (
                      <Popconfirm title="Delete this bill?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => handleDeleteBill(bill.uid)}>
                        <Button size="small" danger icon={<DeleteOutlined />} />
                      </Popconfirm>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {materialsItem && (
        <MaterialsModal
          open={!!materialsItem}
          orderItemUid={materialsItem.uid}
          orderItemLabel={materialsItem.label}
          onClose={() => setMaterialsItem(null)}
        />
      )}

      {billModal && orderUid && (
        <BillFormModal
          open={!!billModal}
          mode={billModal.mode}
          orderUid={orderUid}
          orderItems={billOrderItems}
          bill={billModal.bill}
          onClose={() => setBillModal(null)}
          onSaved={loadBills}
        />
      )}

      <EditOrderModal
        open={editOpen}
        order={order}
        statuses={statuses}
        onClose={() => setEditOpen(false)}
        onSaved={load}
      />

      <WhatsAppMessagesModal
        open={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        customerName={order.customerName}
        customerMobile={order.customerMobile}
        boutiqueName={localStorage.getItem('boutiqueName')}
      />
    </div>
  );
}
