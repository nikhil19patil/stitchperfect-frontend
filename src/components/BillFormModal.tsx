import { useEffect, useMemo, useState } from 'react';
import { Modal, Checkbox, Input, InputNumber, Typography, App, Empty } from 'antd';
import { createBill, updateBill } from '../api/bills';
import type { Bill, BillItemInput } from '../api/bills';
import { colors } from '../theme';

const { Text } = Typography;

export interface BillOrderItem {
  uid: string;
  label: string;
}

interface RowState {
  checked: boolean;
  remark: string;
  price: number | null;
}

interface Props {
  open: boolean;
  mode: 'create' | 'edit';
  orderUid: string;
  /** All order items in this order, with a display label. */
  orderItems: BillOrderItem[];
  /** Order-item uids already part of OTHER bills (excluded from selection). */
  billedElsewhere: Set<string>;
  /** The bill being edited (edit mode only). */
  bill?: Bill | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function BillFormModal({ open, mode, orderUid, orderItems, billedElsewhere, bill, onClose, onSaved }: Props) {
  const { message } = App.useApp();
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [saving, setSaving] = useState(false);

  // Candidate items: everything not billed elsewhere (current bill's items are allowed in edit).
  const candidates = useMemo(
    () => orderItems.filter((i) => !billedElsewhere.has(i.uid)),
    [orderItems, billedElsewhere]
  );

  useEffect(() => {
    if (!open) return;
    const byOrderItem = new Map((bill?.items ?? []).map((it) => [it.orderItemUid, it]));
    const initial: Record<string, RowState> = {};
    candidates.forEach((c) => {
      const existing = byOrderItem.get(c.uid);
      initial[c.uid] = existing
        ? { checked: true, remark: existing.remark ?? '', price: existing.price }
        : { checked: false, remark: '', price: null };
    });
    setRows(initial);
  }, [open, bill, candidates]);

  const update = (uid: string, patch: Partial<RowState>) =>
    setRows((prev) => ({ ...prev, [uid]: { ...prev[uid], ...patch } }));

  const total = useMemo(
    () => Object.values(rows).reduce((sum, r) => sum + (r.checked ? r.price ?? 0 : 0), 0),
    [rows]
  );

  const handleSave = async () => {
    const items: BillItemInput[] = candidates
      .filter((c) => rows[c.uid]?.checked)
      .map((c) => ({
        orderItemUid: c.uid,
        remark: rows[c.uid].remark.trim() || null,
        price: rows[c.uid].price ?? 0,
      }));

    if (items.length === 0) {
      message.error('Select at least one item to bill');
      return;
    }

    setSaving(true);
    try {
      if (mode === 'create') {
        await createBill(orderUid, items);
        message.success('Bill generated');
      } else if (bill) {
        await updateBill(bill.uid, items);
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
      width={640}
      destroyOnClose
    >
      {candidates.length === 0 ? (
        <Empty description="All order items are already billed" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {candidates.map((c) => {
            const row = rows[c.uid];
            if (!row) return null;
            return (
              <div
                key={c.uid}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: 10,
                  border: '1px solid #f0f0f0',
                  borderRadius: 10,
                  background: row.checked ? '#F0FBF9' : '#fff',
                }}
              >
                <Checkbox checked={row.checked} onChange={(e) => update(c.uid, { checked: e.target.checked })} />
                <Text style={{ flex: 1, minWidth: 110, fontWeight: 500 }}>{c.label}</Text>
                <Input
                  placeholder="Comment (optional)"
                  value={row.remark}
                  onChange={(e) => update(c.uid, { remark: e.target.value })}
                  style={{ width: 180 }}
                  disabled={!row.checked}
                />
                <InputNumber
                  placeholder="Price"
                  prefix="₹"
                  min={0}
                  value={row.price ?? undefined}
                  onChange={(v) => update(c.uid, { price: v })}
                  style={{ width: 120 }}
                  disabled={!row.checked}
                />
              </div>
            );
          })}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 6,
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
