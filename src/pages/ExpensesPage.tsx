import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Card, Table, Button, Modal, Form, Input, InputNumber, DatePicker, Typography, Popconfirm,
  Row, Col, Statistic, App as AntApp,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { can } from '../permissions';
import {
  getExpenses, createExpense, updateExpense, deleteExpense, type Expense,
} from '../api/expenses';

const { Title, Text } = Typography;

export default function ExpensesPage() {
  const { message } = AntApp.useApp();
  const [month, setMonth] = useState<Dayjs>(dayjs());
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const canAdd = can('expenses', 'add');
  const canEdit = can('expenses', 'edit');
  const canDelete = can('expenses', 'delete');

  const load = async (m: Dayjs) => {
    setLoading(true);
    try {
      const from = m.startOf('month').format('YYYY-MM-DD');
      const to = m.endOf('month').format('YYYY-MM-DD');
      const data = await getExpenses(from, to);
      setRows(data.expenses);
      setTotal(data.total);
    } catch {
      message.error('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(month); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [month]);

  if (!can('expenses', 'view')) return <Navigate to="/" replace />;

  const openAdd = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ expenseDate: dayjs() });
    setModalOpen(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    form.setFieldsValue({
      title: e.title, amount: e.amount, expenseDate: dayjs(e.expenseDate), note: e.note ?? '',
    });
    setModalOpen(true);
  };

  const submit = async () => {
    let values: { title: string; amount: number; expenseDate: Dayjs; note?: string };
    try { values = await form.validateFields(); } catch { return; }
    setSaving(true);
    try {
      const input = {
        title: values.title.trim(),
        amount: values.amount,
        expenseDate: values.expenseDate.format('YYYY-MM-DD'),
        note: values.note?.trim() || undefined,
      };
      if (editing) {
        await updateExpense(editing.uid, input);
        message.success('Expense updated');
      } else {
        await createExpense(input);
        message.success('Expense added');
      }
      setModalOpen(false);
      load(month);
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (e: Expense) => {
    try {
      await deleteExpense(e.uid);
      message.success('Expense deleted');
      load(month);
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to delete expense');
    }
  };

  const inr = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div style={{ padding: '0 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Expenses</Title>
          <Text type="secondary">Track raw-material and other spending per month</Text>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <DatePicker picker="month" value={month} onChange={(m) => m && setMonth(m)} allowClear={false} />
          {canAdd && <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>Add Expense</Button>}
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic title={`Total spent — ${month.format('MMMM YYYY')}`} value={total} precision={2} prefix="₹" />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card><Statistic title="Entries this month" value={rows.length} /></Card>
        </Col>
      </Row>

      <Card>
        <Table
          rowKey="uid"
          loading={loading}
          dataSource={rows}
          pagination={false}
          scroll={{ x: 560 }}
          columns={[
            { title: 'Date', dataIndex: 'expenseDate', width: 120, render: (d: string) => dayjs(d).format('DD MMM YYYY') },
            { title: 'Item', dataIndex: 'title' },
            { title: 'Note', dataIndex: 'note', render: (n?: string | null) => n || <Text type="secondary">—</Text> },
            { title: 'Amount', dataIndex: 'amount', align: 'right' as const, width: 130, render: (a: number) => <Text strong>{inr(a)}</Text> },
            ...(canEdit || canDelete ? [{
              title: 'Actions', width: 120, align: 'right' as const,
              render: (_: unknown, e: Expense) => (
                <>
                  {canEdit && <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(e)} />}
                  {canDelete && (
                    <Popconfirm title="Delete this expense?" okText="Delete" okType="danger" onConfirm={() => remove(e)}>
                      <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  )}
                </>
              ),
            }] : []),
          ]}
          summary={() => (
            <Table.Summary fixed>
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={3}><Text strong>Total</Text></Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right"><Text strong>{inr(total)}</Text></Table.Summary.Cell>
                {(canEdit || canDelete) && <Table.Summary.Cell index={2}> </Table.Summary.Cell>}
              </Table.Summary.Row>
            </Table.Summary>
          )}
        />
      </Card>

      <Modal
        title={editing ? 'Edit Expense' : 'Add Expense'}
        open={modalOpen}
        onOk={submit}
        confirmLoading={saving}
        onCancel={() => setModalOpen(false)}
        okText={editing ? 'Save' : 'Add'}
        destroyOnClose
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item name="title" label="Item" rules={[{ required: true, message: 'What did you buy? e.g. Aster, Dhaga' }]}>
            <Input placeholder="e.g. Aster, Dhaga, buttons" autoFocus />
          </Form.Item>
          <Form.Item name="amount" label="Amount (₹)" rules={[{ required: true, message: 'Enter the amount' }, { type: 'number', min: 0.01, message: 'Amount must be greater than 0' }]}>
            <InputNumber style={{ width: '100%' }} min={0} precision={2} placeholder="0.00" />
          </Form.Item>
          <Form.Item name="expenseDate" label="Date" rules={[{ required: true, message: 'Pick a date' }]}>
            <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" allowClear={false} />
          </Form.Item>
          <Form.Item name="note" label="Note (optional)">
            <Input.TextArea rows={2} placeholder="Any details — vendor, quantity, etc." maxLength={1000} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
