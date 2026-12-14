import { useEffect, useState } from 'react';
import { Modal, Form, Select, DatePicker, InputNumber, Input, App } from 'antd';
import dayjs from 'dayjs';
import {
  createWorkEntry, updateWorkEntry,
} from '../api/work';
import type { WorkType, BoutiqueMember, WorkOrderSummary, WorkEntry } from '../api/work';
import { can } from '../permissions';

interface Props {
  open: boolean;
  mode: 'add' | 'edit';
  entry?: WorkEntry | null;
  workTypes: WorkType[];
  members: BoutiqueMember[];
  orders: WorkOrderSummary[];
  onClose: () => void;
  onSaved: () => void;
}

interface FormValues {
  employeeUid?: string;
  orderUid?: string;
  workTypeUid: string;
  workDate: dayjs.Dayjs;
  quantity: number;
  amount: number | null;
  comments?: string;
}

export default function WorkEntryModal({ open, mode, entry, workTypes, members, orders, onClose, onSaved }: Props) {
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && entry) {
      form.setFieldsValue({
        employeeUid: entry.employeeUid,
        orderUid: entry.orderUid ?? undefined,
        workTypeUid: entry.workTypeUid,
        workDate: dayjs(entry.workDate),
        quantity: entry.quantity,
        amount: entry.amount,
        comments: entry.comments ?? undefined,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({ workDate: dayjs(), quantity: 1, amount: null });
    }
  }, [open, mode, entry, form]);

  // Autofill amount from work type's default when type changes (add mode)
  const onWorkTypeChange = (uid: string) => {
    const wt = workTypes.find((t) => t.uid === uid);
    if (wt?.defaultAmount != null && !form.getFieldValue('amount')) {
      form.setFieldsValue({ amount: wt.defaultAmount });
    }
  };

  const handleOk = async () => {
    let values: FormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    setSubmitting(true);
    try {
      const base = {
        workTypeUid: values.workTypeUid,
        workDate: values.workDate.format('YYYY-MM-DD'),
        quantity: values.quantity,
        amount: values.amount ?? null,
        comments: values.comments?.trim() || null,
      };
      if (mode === 'add') {
        await createWorkEntry({ ...base, employeeUid: values.employeeUid ?? null, orderUid: values.orderUid ?? null });
        message.success('Work entry added');
      } else if (entry) {
        await updateWorkEntry(entry.uid, { ...base, orderUid: values.orderUid ?? null });
        message.success('Work entry updated');
      }
      onSaved();
      onClose();
    } catch {
      message.error('Failed to save work entry');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={mode === 'add' ? 'Log Work Entry' : 'Edit Work Entry'}
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      okText={mode === 'add' ? 'Add' : 'Save'}
      confirmLoading={submitting}
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <Form.Item name="orderUid" label="Order">
          <Select
            showSearch
            allowClear
            placeholder="Link an order (optional)"
            optionFilterProp="label"
            options={orders.map((o) => {
              const name = o.customerName || o.uid;
              const date = o.orderDate ? ` (${dayjs(o.orderDate).format('DD/MM/YYYY')})` : '';
              return { value: o.uid, label: `${name}${date}` };
            })}
          />
        </Form.Item>

        {mode === 'add' && can('work', 'approve') && (
          <Form.Item name="employeeUid" label="Employee">
            <Select
              showSearch
              allowClear
              placeholder="Self (default) or pick a member"
              optionFilterProp="label"
              options={members.map((m) => ({ value: m.uid, label: `${m.name} (${m.roleName})` }))}
            />
          </Form.Item>
        )}

        <Form.Item name="workTypeUid" label="Work Type" rules={[{ required: true, message: 'Select a work type' }]}>
          <Select
            placeholder="Select work type"
            onChange={onWorkTypeChange}
            options={workTypes.map((t) => ({
              value: t.uid,
              label: t.defaultAmount != null ? `${t.name} (₹${t.defaultAmount}/pc)` : t.name,
            }))}
          />
        </Form.Item>

        <Form.Item name="workDate" label="Date" rules={[{ required: true, message: 'Select a date' }]}>
          <DatePicker format="DD MMM YYYY" allowClear={false} style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item name="quantity" label="Quantity" rules={[{ required: true, message: 'Enter quantity' }]}>
          <InputNumber min={1} style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item name="amount" label="Amount (₹)">
          <InputNumber min={0} style={{ width: '100%' }} placeholder="Optional" />
        </Form.Item>

        <Form.Item name="comments" label="Comments">
          <Input.TextArea rows={2} placeholder="Optional" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
