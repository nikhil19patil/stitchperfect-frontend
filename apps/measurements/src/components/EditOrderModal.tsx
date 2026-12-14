import { useEffect, useState } from 'react';
import { App, DatePicker, Descriptions, InputNumber, Modal, Select, Typography } from 'antd';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { updateOrder } from '../api/orders';
import type { OrderDetails, OrderStatus } from '../api/orders';
import { colors } from '../theme';

const { Text } = Typography;

interface Props {
  open: boolean;
  order: OrderDetails;
  statuses: OrderStatus[];
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Edit the order's own details — progress, dates and money. Mirrors the Android
 * "Order Information" dialog so the two clients stay in step.
 *
 * The order date is deliberately read-only: it records when the order was placed, and
 * back-dating it would silently move the order between months in the revenue reports.
 * Everything else here is editable.
 */
export default function EditOrderModal({ open, order, statuses, onClose, onSaved }: Props) {
  const { message } = App.useApp();

  const [dueDate, setDueDate] = useState<Dayjs | null>(null);
  const [statusUid, setStatusUid] = useState<string | undefined>(undefined);
  const [estimatedCost, setEstimatedCost] = useState<number | null>(0);
  const [saving, setSaving] = useState(false);

  // Re-seed every time the modal opens so a cancelled edit never leaks into the next one.
  useEffect(() => {
    if (!open) return;
    setDueDate(order.dueDate ? dayjs(order.dueDate) : null);
    setStatusUid(statuses.find((s) => s.status === order.statusName)?.uid);
    setEstimatedCost(order.estimatedCost);
  }, [open, order, statuses]);

  const currentStatusUid = statuses.find((s) => s.status === order.statusName)?.uid;
  const hasChanges =
    statusUid !== currentStatusUid ||
    (estimatedCost ?? 0) !== order.estimatedCost ||
    (dueDate ? dueDate.format('YYYY-MM-DD') : null) !==
      (order.dueDate ? dayjs(order.dueDate).format('YYYY-MM-DD') : null);

  const handleSave = async () => {
    if (!statusUid) {
      message.error('Select a status');
      return;
    }
    setSaving(true);
    try {
      await updateOrder(order.uid, {
        userUid: order.userUid,
        // Due date is optional; null clears it. The API takes a timestamp, so anchor
        // the date-only picker to start of day when one is set.
        dueDate: dueDate ? dueDate.startOf('day').format('YYYY-MM-DDTHH:mm:ss') : null,
        estimatedCost: estimatedCost ?? 0,
        statusUid,
      });
      message.success('Order updated');
      onSaved();
      onClose();
    } catch (err: any) {
      message.error(err?.response?.data?.message ?? 'Failed to update order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Order Details"
      onCancel={onClose}
      onOk={handleSave}
      okText="Save"
      confirmLoading={saving}
      // Matches the Android dialog, where Update only appears once something changed.
      okButtonProps={{ disabled: !hasChanges }}
      destroyOnHidden
    >
      <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
        <Descriptions.Item label="Customer">{order.customerName}</Descriptions.Item>
        <Descriptions.Item label="Order date">
          {order.orderDate ? dayjs(order.orderDate).format('DD MMM YYYY') : '—'}
        </Descriptions.Item>
      </Descriptions>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <Text type="secondary" style={{ fontSize: 12 }}>Status</Text>
          <Select
            style={{ width: '100%', marginTop: 4 }}
            value={statusUid}
            onChange={setStatusUid}
            placeholder="Select status"
            options={statuses.map((s) => ({
              value: s.uid,
              label: s.status.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
            }))}
          />
        </div>

        <div>
          <Text type="secondary" style={{ fontSize: 12 }}>Due date</Text>
          <DatePicker
            style={{ width: '100%', marginTop: 4 }}
            value={dueDate}
            onChange={setDueDate}
            format="DD MMM YYYY"
            placeholder="No due date"
            allowClear
          />
        </div>

        <div>
          <Text type="secondary" style={{ fontSize: 12 }}>Estimated cost (₹)</Text>
          <InputNumber
            style={{ width: '100%', marginTop: 4 }}
            value={estimatedCost}
            onChange={setEstimatedCost}
            min={0}
            precision={2}
            inputMode="decimal"
            placeholder="0.00"
          />
        </div>

        <Text type="secondary" style={{ fontSize: 12, color: colors.textSecondary }}>
          What this order earns is recorded on its bills, not here.
        </Text>
      </div>
    </Modal>
  );
}
