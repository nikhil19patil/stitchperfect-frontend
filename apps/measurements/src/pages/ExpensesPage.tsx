import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Card, Table, Button, Modal, Form, Input, InputNumber, DatePicker, Typography, Popconfirm,
  Row, Col, Statistic, App as AntApp, Upload, Image, Space, Segmented,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, PaperClipOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { can } from '../permissions';
import {
  getExpenses, createExpense, updateExpense, deleteExpense, uploadBillImage, removeBillImage,
  type Expense,
} from '../api/expenses';
import { compressImage } from '../utils/imageCompression';

const { Title, Text } = Typography;

export default function ExpensesPage() {
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'month' | 'year'>('month');
  const [anchor, setAnchor] = useState<Dayjs>(dayjs());
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  // Bill photo state for the add/edit modal.
  const [billFile, setBillFile] = useState<File | null>(null);   // newly picked file to upload
  const [billPreview, setBillPreview] = useState<string | null>(null); // existing or picked image URL
  const [billCleared, setBillCleared] = useState(false);         // existing image removed while editing

  const canAdd = can('expenses', 'add');
  const canEdit = can('expenses', 'edit');
  const canDelete = can('expenses', 'delete');

  const load = async (a: Dayjs, m: 'month' | 'year') => {
    setLoading(true);
    try {
      const from = a.startOf(m).format('YYYY-MM-DD');
      const to = a.endOf(m).format('YYYY-MM-DD');
      const data = await getExpenses(from, to);
      setRows(data.expenses);
      setTotal(data.total);
    } catch {
      message.error('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  const reload = () => load(anchor, mode);

  useEffect(() => { load(anchor, mode); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [anchor, mode]);

  const periodLabel = mode === 'year' ? anchor.format('YYYY') : anchor.format('MMMM YYYY');

  if (!can('expenses', 'view')) return <Navigate to="/" replace />;

  const resetBill = () => { setBillFile(null); setBillPreview(null); setBillCleared(false); };

  const openAdd = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ expenseDate: dayjs() });
    resetBill();
    setModalOpen(true);
  };

  const openEdit = (e: Expense) => {
    setEditing(e);
    form.setFieldsValue({
      title: e.title, amount: e.amount, expenseDate: dayjs(e.expenseDate), note: e.note ?? '',
    });
    resetBill();
    setBillPreview(e.billImageUrl ?? null);
    setModalOpen(true);
  };

  const pickBill = (file: File) => {
    // Compress/convert to JPEG immediately — same logic as order images — so the
    // bill photo we upload is shrunk to target size (and HEIC camera captures become
    // a renderable JPEG). Done async; antd auto-upload is prevented below.
    (async () => {
      let prepared = file;
      try {
        prepared = await compressImage(file);
      } catch {
        prepared = file;
      }
      setBillFile(prepared);
      setBillPreview(URL.createObjectURL(prepared));
      setBillCleared(false);
    })();
    return false; // prevent antd auto-upload
  };

  const clearBill = () => { setBillFile(null); setBillPreview(null); setBillCleared(true); };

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
      const saved = editing ? await updateExpense(editing.uid, input) : await createExpense(input);
      // Bill photo: upload a newly picked file, or remove an existing one that was cleared.
      if (billFile) {
        await uploadBillImage(saved.uid, billFile);
      } else if (editing && billCleared && editing.billImageUrl) {
        await removeBillImage(saved.uid);
      }
      message.success(editing ? 'Expense updated' : 'Expense added');
      setModalOpen(false);
      reload();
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
      reload();
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to delete expense');
    }
  };

  const inr = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div style={{ padding: '0 16px', maxWidth: 960, margin: '0 auto' }}>
      <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')} style={{ marginBottom: 8, paddingLeft: 0 }}>
        Dashboard
      </Button>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Expenses</Title>
          <Text type="secondary">Track raw-material and other spending</Text>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <Segmented
            value={mode}
            onChange={(v) => setMode(v as 'month' | 'year')}
            options={[{ label: 'Monthly', value: 'month' }, { label: 'Yearly', value: 'year' }]}
          />
          <DatePicker picker={mode} value={anchor} onChange={(a) => a && setAnchor(a)} allowClear={false} />
          {canAdd && <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>Add Expense</Button>}
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic title={`Total spent — ${periodLabel}`} value={total} precision={2} prefix="₹" />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card><Statistic title={mode === 'year' ? 'Entries this year' : 'Entries this month'} value={rows.length} /></Card>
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
            {
              title: 'Bill', dataIndex: 'billImageUrl', width: 72, align: 'center' as const,
              render: (url?: string | null) => url
                ? <Image src={url} width={40} height={40} style={{ objectFit: 'cover', borderRadius: 6 }} />
                : <Text type="secondary">—</Text>,
            },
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
                <Table.Summary.Cell index={0} colSpan={4}><Text strong>Total</Text></Table.Summary.Cell>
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
          <Form.Item label="Bill photo (optional)">
            {billPreview ? (
              <Space direction="vertical">
                <Image src={billPreview} width={120} style={{ borderRadius: 8 }} />
                <Button size="small" danger icon={<DeleteOutlined />} onClick={clearBill}>Remove photo</Button>
              </Space>
            ) : (
              <Upload accept="image/*" maxCount={1} showUploadList={false} beforeUpload={pickBill}>
                <Button icon={<PaperClipOutlined />}>Select / upload photo</Button>
              </Upload>
            )}
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
