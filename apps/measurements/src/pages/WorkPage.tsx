import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Card, Tag, Typography, Spin, Empty, Button, Select, Space, Popconfirm, Modal, InputNumber, App,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  getWorkTypes, getWorkEntries, getBoutiqueMembers, getWorkOrders,
  approveWorkEntry, rejectWorkEntry, deleteWorkEntry,
} from '../api/work';
import type { WorkEntry, WorkType, BoutiqueMember, WorkOrderSummary } from '../api/work';
import { colors } from '../theme';
import { can } from '../permissions';
import WorkEntryModal from '../components/WorkEntryModal';

const { Title, Text } = Typography;

const STATUS_COLOR: Record<string, string> = {
  pending: '#F59E0B',
  approved: '#10B981',
  rejected: '#EF4444',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function WorkPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<WorkEntry[]>([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [members, setMembers] = useState<BoutiqueMember[]>([]);
  const [orders, setOrders] = useState<WorkOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  // Default the filter to the current month; the user can widen it to other months/all.
  const [year, setYear] = useState<number | null>(dayjs().year());
  const [month, setMonth] = useState<number | null>(dayjs().month() + 1);
  const [employeeUid, setEmployeeUid] = useState<string | null>(null);

  const [modal, setModal] = useState<{ mode: 'add' | 'edit'; entry?: WorkEntry } | null>(null);
  const [approveTarget, setApproveTarget] = useState<WorkEntry | null>(null);
  const [approveAmount, setApproveAmount] = useState<number | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const loadEntries = useCallback(() => {
    setLoading(true);
    getWorkEntries()
      .then(setEntries)
      .catch(() => {
        setEntries([]);
        message.error('Failed to load work entries');
      })
      .finally(() => setLoading(false));
  }, [message]);

  useEffect(() => {
    loadEntries();
    getWorkTypes().then(setWorkTypes).catch(() => setWorkTypes([]));
    getBoutiqueMembers().then(setMembers).catch(() => setMembers([]));
    getWorkOrders().then(setOrders).catch(() => setOrders([]));
  }, [loadEntries]);

  const customerByOrder = useMemo(() => {
    const map = new Map<string, string>();
    orders.forEach((o) => { if (o.customerName) map.set(o.uid, o.customerName); });
    return map;
  }, [orders]);

  const years = useMemo(() => {
    const set = new Set<number>();
    entries.forEach((e) => { const y = dayjs(e.workDate).year(); if (!isNaN(y)) set.add(y); });
    return Array.from(set).sort((a, b) => b - a);
  }, [entries]);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      const d = dayjs(e.workDate);
      if (year != null && d.year() !== year) return false;
      if (month != null && d.month() + 1 !== month) return false;
      if (employeeUid && e.employeeUid !== employeeUid) return false;
      return true;
    });
  }, [entries, year, month, employeeUid]);

  // Managers (edit/delete/approve) get all filters + total; add-only users get
  // year/month filters + total. Both see the running sum of the filtered entries.
  const isManager = can('work', 'edit') || can('work', 'delete') || can('work', 'approve');
  const isAddOnly = can('work', 'add') && !isManager;
  const showFilters = isManager || isAddOnly;
  // Only approved work is owed: pending and rejected entries stay in the list but
  // never count towards the total.
  const filteredTotal = useMemo(
    () => filtered
      .filter((e) => e.status?.toLowerCase() === 'approved')
      .reduce((sum, e) => sum + (e.amount ?? 0), 0),
    [filtered]
  );

  const doApprove = async () => {
    if (!approveTarget) return;
    setBusyUid(approveTarget.uid);
    try {
      await approveWorkEntry(approveTarget.uid, approveAmount);
      message.success('Entry approved');
      setApproveTarget(null);
      loadEntries();
    } catch {
      message.error('Failed to approve');
    } finally {
      setBusyUid(null);
    }
  };

  const doReject = async (uid: string) => {
    setBusyUid(uid);
    try {
      await rejectWorkEntry(uid);
      message.success('Entry rejected');
      loadEntries();
    } catch {
      message.error('Failed to reject');
    } finally {
      setBusyUid(null);
    }
  };

  const doDelete = async (uid: string) => {
    setBusyUid(uid);
    try {
      await deleteWorkEntry(uid);
      message.success('Entry deleted');
      loadEntries();
    } catch {
      message.error('Failed to delete');
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div style={{ padding: '0 16px', maxWidth: 700, margin: '0 auto' }}>
      <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')} style={{ marginBottom: 8, paddingLeft: 0 }}>
        Dashboard
      </Button>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12 }}>
        <Title level={4} style={{ margin: 0, color: colors.textPrimary }}>Work Entries</Title>
        {can('work', 'add') && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ mode: 'add' })}>
            Log Work
          </Button>
        )}
      </div>

      {/* Filters — managers get year/month/employee, add-only users get year/month.
          Both see the running total of the filtered entries below. */}
      {showFilters && (
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Select
              placeholder="Year"
              allowClear
              value={year ?? undefined}
              onChange={(v) => setYear(v ?? null)}
              style={{ width: 110 }}
              options={years.map((y) => ({ value: y, label: String(y) }))}
            />
            <Select
              placeholder="Month"
              allowClear
              value={month ?? undefined}
              onChange={(v) => setMonth(v ?? null)}
              style={{ width: 120 }}
              options={MONTHS.map((m, i) => ({ value: i + 1, label: m }))}
            />
            {isManager && (
              <Select
                placeholder="Employee"
                allowClear
                showSearch
                optionFilterProp="label"
                value={employeeUid ?? undefined}
                onChange={(v) => setEmployeeUid(v ?? null)}
                style={{ width: 180 }}
                options={members.map((m) => ({ value: m.uid, label: m.name }))}
              />
            )}
          </Space>

          <div style={{ marginTop: 10 }}>
            <Text style={{ fontSize: 15 }}>
              Approved total:{' '}
              <Text strong style={{ fontSize: 16, color: colors.primary }}>
                ₹{filteredTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </Text>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}><Spin size="large" /></div>
      ) : filtered.length === 0 ? (
        <Empty description="No work entries" style={{ marginTop: 40 }} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((e) => {
            const orderCustomer = e.orderUid ? customerByOrder.get(e.orderUid) : null;
            const sc = STATUS_COLOR[e.status] ?? '#6B7280';
            return (
              <Card key={e.uid} style={{ borderRadius: 12 }} styles={{ body: { padding: 14 } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text strong style={{ fontSize: 15, color: colors.textPrimary }}>{e.workTypeName ?? '—'}</Text>
                  <Tag color={sc} style={{ borderRadius: 12, textTransform: 'capitalize', fontWeight: 500 }}>{e.status}</Tag>
                </div>

                {orderCustomer && (
                  <div style={{ fontSize: 13, color: colors.textSecondary }}>Order: {orderCustomer}</div>
                )}

                <div style={{ display: 'flex', gap: 16, fontSize: 13, color: colors.textSecondary, marginTop: 2 }}>
                  <span>Date: {dayjs(e.workDate).format('DD MMM YYYY')}</span>
                  <span>Qty: {e.quantity}</span>
                  {e.amount != null && <span style={{ color: colors.primary, fontWeight: 600 }}>₹{e.amount}</span>}
                </div>

                {e.employeeName && (
                  <div style={{ fontSize: 13, color: colors.textSecondary, marginTop: 2 }}>By: {e.employeeName}</div>
                )}

                {e.comments && (
                  <div style={{ fontSize: 13, color: colors.textSecondary, marginTop: 2 }}>Note: {e.comments}</div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                  {e.status === 'pending' && can('work', 'approve') && (
                    <>
                      <Button
                        size="small"
                        type="primary"
                        icon={<CheckOutlined />}
                        loading={busyUid === e.uid}
                        onClick={() => { setApproveTarget(e); setApproveAmount(e.amount); }}
                      >
                        Approve
                      </Button>
                      <Popconfirm title="Reject this entry?" okText="Reject" okButtonProps={{ danger: true }} onConfirm={() => doReject(e.uid)}>
                        <Button size="small" danger icon={<CloseOutlined />}>Reject</Button>
                      </Popconfirm>
                    </>
                  )}
                  {can('work', 'edit') && (
                    <Button size="small" icon={<EditOutlined />} onClick={() => setModal({ mode: 'edit', entry: e })}>Edit</Button>
                  )}
                  {can('work', 'delete') && (
                    <Popconfirm title="Delete this entry?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => doDelete(e.uid)}>
                      <Button size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {modal && (
        <WorkEntryModal
          open={!!modal}
          mode={modal.mode}
          entry={modal.entry}
          workTypes={workTypes}
          members={members}
          orders={orders}
          onClose={() => setModal(null)}
          onSaved={loadEntries}
        />
      )}

      <Modal
        title="Approve Work Entry"
        open={!!approveTarget}
        onCancel={() => setApproveTarget(null)}
        onOk={doApprove}
        okText="Approve"
        confirmLoading={busyUid === approveTarget?.uid}
      >
        <Text type="secondary">Confirm the amount to approve (optional):</Text>
        <InputNumber
          min={0}
          value={approveAmount ?? undefined}
          onChange={(v) => setApproveAmount(v)}
          style={{ width: '100%', marginTop: 8 }}
          placeholder="Amount (₹)"
        />
      </Modal>
    </div>
  );
}
