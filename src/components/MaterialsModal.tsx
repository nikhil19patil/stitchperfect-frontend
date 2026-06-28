import { useEffect, useState } from 'react';
import { Modal, Button, Input, InputNumber, Checkbox, Space, Spin, App, Typography } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { getOrderItemMaterials, updateOrderItemMaterials } from '../api/orders';
import type { MaterialInput } from '../api/orders';
import { can } from '../permissions';

const { Text } = Typography;

interface Props {
  orderItemUid: string;
  orderItemLabel: string;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export default function MaterialsModal({ orderItemUid, orderItemLabel, open, onClose, onSaved }: Props) {
  const { message } = App.useApp();
  const canEdit = can('materials', 'edit') || can('materials', 'add');
  const [rows, setRows] = useState<MaterialInput[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    getOrderItemMaterials(orderItemUid)
      .then((mats) =>
        setRows(mats.map((m) => ({ id: m.id, description: m.description, amount: m.amount, isPurchased: m.isPurchased })))
      )
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [open, orderItemUid]);

  const addRow = () => setRows((r) => [...r, { description: '', amount: null, isPurchased: false }]);
  const removeRow = (i: number) => setRows((r) => r.filter((_, idx) => idx !== i));
  const update = (i: number, patch: Partial<MaterialInput>) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const save = async () => {
    const valid = rows.filter((r) => r.description.trim() !== '');
    setSaving(true);
    try {
      await updateOrderItemMaterials(orderItemUid, valid);
      message.success('Materials saved');
      onSaved?.();
      onClose();
    } catch {
      message.error('Failed to save materials');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Materials — ${orderItemLabel}`}
      open={open}
      onCancel={onClose}
      onOk={save}
      okText="Save"
      confirmLoading={saving}
      footer={canEdit ? undefined : null}
      width={560}
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: 24 }}><Spin /></div>
      ) : (
        <Space direction="vertical" style={{ width: '100%' }} size={10}>
          {rows.length === 0 && <Text type="secondary">No materials.</Text>}
          {rows.map((row, i) => (
            <Space.Compact key={i} style={{ width: '100%' }}>
              <Input
                placeholder="Description"
                value={row.description}
                onChange={(e) => update(i, { description: e.target.value })}
                style={{ flex: 1 }}
                disabled={!canEdit}
              />
              <InputNumber
                placeholder="₹"
                value={row.amount ?? undefined}
                onChange={(v) => update(i, { amount: v })}
                min={0}
                style={{ width: 90 }}
                disabled={!canEdit}
              />
              <Button
                style={{ width: 110 }}
                type={row.isPurchased ? 'primary' : 'default'}
                onClick={() => update(i, { isPurchased: !row.isPurchased })}
                disabled={!canEdit}
              >
                <Checkbox checked={row.isPurchased} style={{ pointerEvents: 'none', marginRight: 6 }} />
                Bought
              </Button>
              {canEdit && <Button danger icon={<DeleteOutlined />} onClick={() => removeRow(i)} />}
            </Space.Compact>
          ))}
          {canEdit && (
            <Button icon={<PlusOutlined />} onClick={addRow} block>
              Add Material
            </Button>
          )}
        </Space>
      )}
    </Modal>
  );
}
