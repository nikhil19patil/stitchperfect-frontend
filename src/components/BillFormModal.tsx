import { useEffect, useMemo, useState } from 'react';
import { Modal, Checkbox, Input, InputNumber, Typography, Button, App, Empty, DatePicker } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { createBill, updateBill } from '../api/bills';
import type { Bill, BillItemInput } from '../api/bills';
import { colors } from '../theme';

const { Text } = Typography;

export interface BillOrderItem {
  uid: string;
  label: string;
}

interface Line {
  key: string;
  orderItemUid: string;
  checked: boolean;
  name: string;
  remark: string;
  price: number | null;
}

interface Props {
  open: boolean;
  mode: 'create' | 'edit';
  orderUid: string;
  /** All order items in this order (used to seed lines + anchor generic ones). */
  orderItems: BillOrderItem[];
  /** The bill being edited (edit mode only). */
  bill?: Bill | null;
  onClose: () => void;
  onSaved: () => void;
}

let keySeq = 0;
const nextKey = () => `line-${keySeq++}`;

export default function BillFormModal({ open, mode, orderUid, orderItems, bill, onClose, onSaved }: Props) {
  const { message } = App.useApp();
  const [lines, setLines] = useState<Line[]>([]);
  const [saving, setSaving] = useState(false);
  // Bill date — defaults to today, can be backdated (never a future date).
  const [billDate, setBillDate] = useState<Dayjs>(dayjs());

  const anchorUid = orderItems[0]?.uid ?? '';

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && bill) {
      setBillDate(bill.createdAt ? dayjs(bill.createdAt) : dayjs());
      // Load the bill's existing lines.
      setLines(
        bill.items.map((it) => ({
          key: nextKey(),
          orderItemUid: it.orderItemUid,
          checked: true,
          name: it.name,
          remark: it.remark ?? '',
          price: it.price,
        }))
      );
    } else {
      setBillDate(dayjs());
      // Seed one line per order item (unchecked), name defaults to the order type.
      setLines(
        orderItems.map((oi) => ({
          key: nextKey(),
          orderItemUid: oi.uid,
          checked: false,
          name: oi.label,
          remark: '',
          price: null,
        }))
      );
    }
  }, [open, mode, bill, orderItems]);

  const update = (key: string, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const addItem = () =>
    setLines((prev) => [
      ...prev,
      { key: nextKey(), orderItemUid: anchorUid, checked: true, name: '', remark: '', price: null },
    ]);

  const removeLine = (key: string) => setLines((prev) => prev.filter((l) => l.key !== key));

  const total = useMemo(
    () => lines.reduce((sum, l) => sum + (l.checked ? l.price ?? 0 : 0), 0),
    [lines]
  );

  const handleSave = async () => {
    const items: BillItemInput[] = lines
      .filter((l) => l.checked)
      .map((l) => ({
        orderItemUid: l.orderItemUid || anchorUid,
        name: l.name.trim() || 'Item',
        remark: l.remark.trim() || null,
        price: l.price ?? 0,
      }));

    if (items.length === 0) {
      message.error('Add at least one item to bill');
      return;
    }

    setSaving(true);
    try {
      const dateStr = billDate ? billDate.format('YYYY-MM-DD') : null;
      if (mode === 'create') {
        await createBill(orderUid, items, dateStr);
        message.success('Bill generated');
      } else if (bill) {
        await updateBill(bill.uid, items, dateStr);
        message.success('Bill updated');
      }
      onSaved();
      onClose();
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      message.error(msg ?? 'Failed to save bill');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={mode === 'create' ? 'Generate Bill' : `Edit Bill #${bill?.billNumber ?? ''}`}
      open={open}
      onCancel={onClose}
      onOk={handleSave}
      okText={mode === 'create' ? 'Generate' : 'Save'}
      confirmLoading={saving}
      width={680}
      destroyOnClose
    >
      {orderItems.length === 0 ? (
        <Empty description="This order has no items" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
            <Text style={{ minWidth: 64 }}>Bill date</Text>
            <DatePicker
              value={billDate}
              onChange={(d) => setBillDate(d ?? dayjs())}
              allowClear={false}
              format="DD MMM YYYY"
              // Backdating is allowed; a future bill date is not.
              disabledDate={(d) => !!d && d.isAfter(dayjs(), 'day')}
            />
          </div>
          {lines.map((l) => (
            <div
              key={l.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
                padding: 8,
                border: '1px solid #f0f0f0',
                borderRadius: 10,
                background: l.checked ? '#F0FBF9' : '#fff',
              }}
            >
              <Checkbox checked={l.checked} onChange={(e) => update(l.key, { checked: e.target.checked })} />
              <Input
                placeholder="Item name"
                value={l.name}
                onChange={(e) => update(l.key, { name: e.target.value })}
                style={{ width: 150 }}
                disabled={!l.checked}
              />
              <Input
                placeholder="Comment (optional)"
                value={l.remark}
                onChange={(e) => update(l.key, { remark: e.target.value })}
                style={{ flex: 1, minWidth: 130 }}
                disabled={!l.checked}
              />
              <InputNumber
                placeholder="Price"
                prefix="₹"
                min={0}
                value={l.price ?? undefined}
                onChange={(v) => update(l.key, { price: v })}
                style={{ width: 110 }}
                disabled={!l.checked}
              />
              <Button size="small" danger type="text" icon={<DeleteOutlined />} onClick={() => removeLine(l.key)} />
            </div>
          ))}

          <Button type="dashed" icon={<PlusOutlined />} onClick={addItem} block>
            Add item
          </Button>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 2,
              paddingTop: 12,
              borderTop: '2px solid #eee',
            }}
          >
            <Text strong style={{ fontSize: 16 }}>Total (selected)</Text>
            <Text strong style={{ fontSize: 18, color: colors.primary }}>
              ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </div>
        </div>
      )}
    </Modal>
  );
}
