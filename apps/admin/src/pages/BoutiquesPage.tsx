import { useEffect, useState } from 'react'
import {
  Card, Table, Button, Space, Tag, Typography, message, Modal, Form, Input, Select, Alert, Popconfirm, Tooltip, Radio,
  DatePicker, InputNumber, List, Divider,
} from 'antd'
import {
  ShopOutlined, PlusOutlined, EditOutlined, StopOutlined, CheckCircleOutlined, DollarOutlined,
  DeleteOutlined, LoginOutlined, WhatsAppOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import {
  getAllBoutiques, createBoutique, updateBoutique, recordPayment, setExpiry, getPayments, deleteBoutique,
  getPendingSignups, activateBoutique,
} from '../api/boutiques'
import type { PendingSignup } from '../api/boutiques'
import { getAllStaff } from '../api/users'
import { useAuth } from '../context/AuthContext'
import type { Boutique, UserResponse, BoutiquePayment } from '../types'

const { Title, Text } = Typography

/**
 * Boutique management — SUPER ADMIN only.
 * Creating a boutique seeds it completely on the backend: roles + permissions and
 * catalogs (order types, statuses, measurement settings, work types) are cloned
 * from the default boutique, and the chosen owner is assigned as its Admin.
 * Disabling a boutique locks out all its members (super admins keep access).
 */
export const BoutiquesPage: React.FC = () => {
  const { auth, switchBoutique } = useAuth()
  const [boutiques, setBoutiques] = useState<Boutique[]>([])
  const [staff, setStaff] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createForm] = Form.useForm()
  // The boutique's first user: a brand-new login, or an existing staff member.
  const [ownerMode, setOwnerMode] = useState<'new' | 'existing'>('new')

  const [editTarget, setEditTarget] = useState<Boutique | null>(null)
  const [saving, setSaving] = useState(false)
  const [editForm] = Form.useForm()

  const [deleteTarget, setDeleteTarget] = useState<Boutique | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteForm] = Form.useForm()

  const [pending, setPending] = useState<PendingSignup[]>([])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [list, users, pend] = await Promise.all([
        getAllBoutiques(), getAllStaff(), getPendingSignups().catch(() => [] as PendingSignup[]),
      ])
      setBoutiques(list)
      setStaff(users.filter((u) => u.status === 'active'))
      setPending(pend)
    } catch {
      message.error('Failed to load boutiques')
    } finally {
      setLoading(false)
    }
  }

  // After activating, offer a pre-filled WhatsApp welcome to the owner.
  const [welcomeTarget, setWelcomeTarget] = useState<
    { name: string; mobile: string; boutique: string; expiry?: string | null } | null
  >(null)

  // Activate a pending self-signup and start its trial from today.
  const activatePending = async (p: PendingSignup) => {
    try {
      const b = await activateBoutique(p.boutiqueId)
      message.success(`"${p.boutiqueName}" activated`)
      setWelcomeTarget({ name: p.ownerName, mobile: p.ownerMobile, boutique: p.boutiqueName, expiry: b.subscriptionExpiryDate })
      fetchData()
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to activate boutique')
    }
  }

  // Pre-filled welcome the super admin reviews and sends in WhatsApp.
  const welcomeMessage = (name: string, boutique: string, expiry?: string | null) => {
    const until = expiry ? ` and is valid until ${dayjs(expiry).format('DD MMM YYYY')}` : ''
    return `Hello ${name}! 👋\n\n`
      + `Welcome to Stitch Perfect — your boutique "${boutique}" is now active. 🎉\n\n`
      + `Your free trial has started${until}.\n\n`
      + `📲 To get started, download our Android app: https://stitchperfect.in/android-app\n\n`
      + `Prefer your browser? You can also use the web version at https://stitchperfect.in\n\n`
      + `Log in with your mobile number and the password you set during signup.\n\n`
      + `Need any help getting started? Just reply here. 🙂`
  }
  const whatsappLink = (mobile: string, text: string) => {
    const digits = mobile.replace(/\D/g, '')
    const intl = digits.length === 10 ? `91${digits}` : digits
    return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`
  }

  useEffect(() => { fetchData() }, [])

  const handleCreate = async () => {
    try {
      const values = await createForm.validateFields()
      setCreating(true)
      const owner =
        ownerMode === 'new'
          ? {
              newOwner: {
                name: values.ownerName.trim(),
                mobile: values.ownerMobile.trim(),
                password: values.ownerPassword,
                email: values.ownerEmail?.trim() || undefined,
              },
            }
          : { ownerUserUid: values.ownerUserUid || undefined }

      const created = await createBoutique(values.name.trim(), owner)
      message.success(`Boutique "${created.name}" created and seeded`)
      setCreateOpen(false)
      createForm.resetFields()
      fetchData()
    } catch (err: any) {
      if (err?.errorFields) return
      message.error(err.response?.data?.message ?? 'Failed to create boutique')
    } finally {
      setCreating(false)
    }
  }

  const handleRename = async () => {
    if (!editTarget) return
    try {
      const values = await editForm.validateFields()
      setSaving(true)
      await updateBoutique(editTarget.id, values.name.trim(), editTarget.status as 'active' | 'inactive')
      message.success('Boutique renamed')
      setEditTarget(null)
      fetchData()
    } catch (err: any) {
      if (err?.errorFields) return
      message.error(err.response?.data?.message ?? 'Failed to rename boutique')
    } finally {
      setSaving(false)
    }
  }

  // ── Subscription management ──
  const [subTarget, setSubTarget] = useState<Boutique | null>(null)
  const [subForm] = Form.useForm()
  const [savingPayment, setSavingPayment] = useState(false)
  const [payments, setPayments] = useState<BoutiquePayment[]>([])
  const [payLoading, setPayLoading] = useState(false)

  const openSubscription = async (b: Boutique) => {
    setSubTarget(b)
    subForm.setFieldsValue({
      amount: undefined,
      paidOn: dayjs(),
      // Default the new expiry to a month after the current one (or a month from today).
      extendsTo: b.subscriptionExpiryDate ? dayjs(b.subscriptionExpiryDate).add(1, 'month') : dayjs().add(1, 'month'),
      method: undefined,
      note: undefined,
    })
    setPayments([])
    setPayLoading(true)
    try {
      setPayments(await getPayments(b.uid))
    } catch {
      /* history is best-effort */
    } finally {
      setPayLoading(false)
    }
  }

  const handleRecordPayment = async () => {
    if (!subTarget) return
    let values: any
    try {
      values = await subForm.validateFields()
    } catch {
      return
    }
    setSavingPayment(true)
    try {
      const updated = await recordPayment(subTarget.id, {
        amount: values.amount,
        paidOn: values.paidOn.format('YYYY-MM-DD'),
        method: values.method?.trim() || undefined,
        note: values.note?.trim() || undefined,
        extendsTo: values.extendsTo.format('YYYY-MM-DD'),
      })
      message.success(`Payment recorded — subscription active until ${dayjs(updated.subscriptionExpiryDate).format('DD MMM YYYY')}`)
      setSubTarget(null)
      fetchData()
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to record payment')
    } finally {
      setSavingPayment(false)
    }
  }

  const handleSetExpiry = async (date: dayjs.Dayjs | null) => {
    if (!subTarget || !date) return
    try {
      await setExpiry(subTarget.id, date.format('YYYY-MM-DD'))
      message.success('Expiry updated')
      setSubTarget(null)
      fetchData()
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to update expiry')
    }
  }

  const handleToggleStatus = async (b: Boutique) => {
    const next = b.status === 'active' ? 'inactive' : 'active'
    try {
      await updateBoutique(b.id, b.name, next)
      message.success(next === 'active' ? `"${b.name}" enabled` : `"${b.name}" disabled — its members are now locked out`)
      fetchData()
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to update boutique status')
    }
  }

  // Impersonate: open the boutique-facing measurement app already signed in as the current
  // super admin, scoped to this boutique. The session is handed over in the URL fragment
  // (never sent to the server). The measurement app installs it at /impersonate.
  const impersonate = (b: Boutique) => {
    if (!auth) return
    const base = import.meta.env.VITE_MEASUREMENT_APP_URL ?? 'https://stitchperfect.in'
    const params = new URLSearchParams({
      token: auth.token,
      userUid: auth.userUid,
      boutiqueUid: b.uid,
      boutiqueName: b.name,
    })
    window.open(`${base}/impersonate#${params.toString()}`, '_blank', 'noopener')
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    let values: { password: string }
    try {
      values = await deleteForm.validateFields()
    } catch {
      return
    }
    setDeleting(true)
    try {
      await deleteBoutique(deleteTarget.id, values.password)
      message.success(`"${deleteTarget.name}" deleted`)
      setDeleteTarget(null)
      deleteForm.resetFields()
      fetchData()
    } catch (err: any) {
      // 409 = boutique still has data; 403 = wrong password.
      message.error(err.response?.data?.message ?? 'Failed to delete boutique')
    } finally {
      setDeleting(false)
    }
  }

  if (!auth?.isSuperAdmin) {
    return <Alert type="warning" showIcon message="Super admin access required" />
  }

  const columns: ColumnsType<Boutique> = [
    {
      title: 'Boutique',
      render: (_, b) => (
        <Space>
          <ShopOutlined style={{ color: b.status === 'active' ? '#7c3aed' : '#bbb' }} />
          <div>
            <div><strong>{b.name}</strong></div>
            <Text type="secondary" style={{ fontSize: 11 }}>{b.uid}</Text>
          </div>
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 110,
      filters: [
        { text: 'Active', value: 'active' },
        { text: 'Disabled', value: 'inactive' },
      ],
      onFilter: (value, b) => b.status === value,
      render: (status) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {status === 'active' ? 'active' : 'disabled'}
        </Tag>
      ),
    },
    {
      title: 'Subscription',
      width: 170,
      render: (_, b) => {
        const active = b.subscriptionActive
        const expiry = b.subscriptionExpiryDate ? dayjs(b.subscriptionExpiryDate) : null
        return (
          <div>
            <Tag color={active ? 'green' : 'volcano'}>{active ? 'Active' : 'Expired'}</Tag>
            <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>
              {expiry ? `${active ? 'until' : 'expired'} ${expiry.format('DD MMM YYYY')}` : 'not set'}
            </div>
          </div>
        )
      },
    },
    {
      title: 'Actions',
      width: 400,
      render: (_, b) => (
        <Space wrap>
          {b.uid === auth.boutiqueUid ? (
            <Tag color="purple">Current</Tag>
          ) : (
            <Button size="small" onClick={() => switchBoutique(b)}>
              Switch to this
            </Button>
          )}
          <Tooltip title="Open this boutique's app signed in as you (super admin) to view and fix their data — opens in a new tab">
            <Button size="small" icon={<LoginOutlined />} onClick={() => impersonate(b)}>
              Impersonate
            </Button>
          </Tooltip>
          <Button size="small" icon={<DollarOutlined />} onClick={() => openSubscription(b)}>
            Subscription
          </Button>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => {
              setEditTarget(b)
              editForm.setFieldsValue({ name: b.name })
            }}
          >
            Rename
          </Button>
          {b.status === 'active' ? (
            <Popconfirm
              title={`Disable "${b.name}"?`}
              description="All its members will immediately lose access. You can re-enable it anytime."
              okText="Disable"
              okType="danger"
              onConfirm={() => handleToggleStatus(b)}
            >
              <Tooltip title={b.uid === auth.boutiqueUid ? 'Switch to another boutique first' : undefined}>
                <Button size="small" danger icon={<StopOutlined />} disabled={b.uid === auth.boutiqueUid}>
                  Disable
                </Button>
              </Tooltip>
            </Popconfirm>
          ) : (
            <Button size="small" type="primary" ghost icon={<CheckCircleOutlined />} onClick={() => handleToggleStatus(b)}>
              Enable
            </Button>
          )}
          <Tooltip title={b.uid === auth.boutiqueUid ? 'Impersonate another boutique first' : 'Delete a duplicate/empty boutique'}>
            <Button
              size="small"
              danger
              icon={<DeleteOutlined />}
              disabled={b.uid === auth.boutiqueUid}
              onClick={() => {
                setDeleteTarget(b)
                deleteForm.resetFields()
              }}
            >
              Delete
            </Button>
          </Tooltip>
        </Space>
      ),
    },
  ]

  return (
    <>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Boutiques</Title>
          <Text type="secondary">Each boutique has fully independent orders, customers, roles, and catalogs</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { createForm.resetFields(); setCreateOpen(true) }}>
          Create Boutique
        </Button>
      </div>

      {pending.length > 0 && (
        <Card
          style={{ marginBottom: 16, borderColor: '#faad14' }}
          styles={{ header: { background: '#fffbe6' } }}
          title={<span><CheckCircleOutlined style={{ color: '#faad14' }} /> Pending activations ({pending.length})</span>}
        >
          <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
            New self-signups awaiting your verification. Contact the owner, then activate.
          </Text>
          <Table
            size="small"
            rowKey="boutiqueUid"
            pagination={false}
            scroll={{ x: 640 }}
            dataSource={pending}
            columns={[
              { title: 'Boutique', dataIndex: 'boutiqueName' },
              { title: 'Owner', dataIndex: 'ownerName' },
              {
                title: 'Mobile',
                dataIndex: 'ownerMobile',
                render: (m: string) => <a href={`tel:${m}`}>{m}</a>,
              },
              {
                title: 'Email',
                dataIndex: 'ownerEmail',
                render: (e?: string | null) => (e ? <a href={`mailto:${e}`}>{e}</a> : <Text type="secondary">—</Text>),
              },
              {
                title: 'Registered',
                dataIndex: 'createdAt',
                render: (d: string) => (d ? dayjs(d).format('DD MMM YYYY') : '—'),
              },
              {
                title: 'Action',
                render: (_: unknown, p: PendingSignup) => (
                  <Popconfirm
                    title={`Activate "${p.boutiqueName}"?`}
                    description="The owner will be able to log in and use the boutique immediately."
                    okText="Activate"
                    onConfirm={() => activatePending(p)}
                  >
                    <Button size="small" type="primary" ghost icon={<CheckCircleOutlined />}>Activate</Button>
                  </Popconfirm>
                ),
              },
            ]}
          />
        </Card>
      )}

      <Card>
        <Table
          columns={columns}
          dataSource={boutiques}
          rowKey="uid"
          loading={loading}
          pagination={false}
          scroll={{ x: 700 }}
        />
      </Card>

      {/* Create */}
      <Modal
        title={<Space><ShopOutlined /><span>Create Boutique</span></Space>}
        open={createOpen}
        onOk={handleCreate}
        onCancel={() => setCreateOpen(false)}
        confirmLoading={creating}
        okText="Create"
        destroyOnClose
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          The new boutique starts fully seeded: Admin/Viewer roles, order types with
          measurement settings, order statuses, and work types are copied from the
          default boutique. It starts with no customers, orders, or staff — only its
          first user, who becomes its Admin.
        </Text>
        <Form form={createForm} layout="vertical">
          <Form.Item
            name="name"
            label="Boutique Name"
            rules={[{ required: true, message: 'Enter a boutique name' }, { min: 3, message: 'At least 3 characters' }]}
          >
            <Input placeholder="e.g. Stitch Perfect — Wakad" autoFocus />
          </Form.Item>

          <Form.Item label="First user (becomes boutique Admin)" style={{ marginBottom: 8 }}>
            <Radio.Group
              value={ownerMode}
              onChange={(e) => setOwnerMode(e.target.value)}
              optionType="button"
              buttonStyle="solid"
              size="small"
            >
              <Radio value="new">Create new user</Radio>
              <Radio value="existing">Use existing staff</Radio>
            </Radio.Group>
          </Form.Item>

          {ownerMode === 'new' ? (
            <>
              <Form.Item
                name="ownerName"
                label="Name"
                rules={[{ required: true, message: 'Enter the user\'s name' }]}
              >
                <Input placeholder="e.g. Priya Sharma" />
              </Form.Item>
              <Form.Item
                name="ownerMobile"
                label="Mobile Number"
                rules={[
                  { required: true, message: 'Enter a mobile number' },
                  { pattern: /^[0-9]{10}$/, message: 'Must be exactly 10 digits' },
                ]}
              >
                <Input placeholder="10-digit mobile — this is their login" maxLength={10} />
              </Form.Item>
              <Form.Item
                name="ownerPassword"
                label="Password"
                rules={[
                  { required: true, message: 'Enter a password' },
                  { min: 6, message: 'At least 6 characters' },
                ]}
              >
                <Input.Password placeholder="Minimum 6 characters" />
              </Form.Item>
              <Form.Item name="ownerEmail" label="Email (optional)">
                <Input placeholder="name@example.com" />
              </Form.Item>
            </>
          ) : (
            <Form.Item
              name="ownerUserUid"
              label="Existing staff member"
              extra="Leave empty to make yourself the owner. Note: this person will then belong to two boutiques."
            >
              <Select
                allowClear
                showSearch
                placeholder="Select a staff member (optional)"
                optionFilterProp="label"
                options={staff.map((u) => ({ value: u.uid, label: `${u.name} (${u.mobile})` }))}
              />
            </Form.Item>
          )}
        </Form>
      </Modal>

      {/* Rename */}
      <Modal
        title={<Space><EditOutlined /><span>Rename Boutique</span></Space>}
        open={!!editTarget}
        onOk={handleRename}
        onCancel={() => setEditTarget(null)}
        confirmLoading={saving}
        okText="Save"
        destroyOnClose
      >
        <Form form={editForm} layout="vertical">
          <Form.Item
            name="name"
            label="Boutique Name"
            rules={[{ required: true, message: 'Enter a boutique name' }, { min: 3, message: 'At least 3 characters' }]}
          >
            <Input autoFocus />
          </Form.Item>
        </Form>
      </Modal>

      {/* Delete boutique (super admin, password-confirmed) */}
      <Modal
        title={<Space><DeleteOutlined /><span>Delete Boutique</span></Space>}
        open={!!deleteTarget}
        onOk={handleDelete}
        onCancel={() => { setDeleteTarget(null); deleteForm.resetFields() }}
        confirmLoading={deleting}
        okText="Delete boutique"
        okButtonProps={{ danger: true }}
        destroyOnClose
      >
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message={<>Permanently delete <b>{deleteTarget?.name}</b>?</>}
          description="This is irreversible. Only empty boutiques can be deleted — if it has any orders, customers, work entries or payments, deletion is blocked to protect real data. Use this to clean up duplicate registrations."
        />
        <Form form={deleteForm} layout="vertical">
          <Form.Item
            name="password"
            label="Confirm with your password"
            rules={[{ required: true, message: 'Enter your password to confirm' }]}
          >
            <Input.Password autoFocus autoComplete="current-password" placeholder="Your super-admin password" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Manage subscription */}
      <Modal
        title={<Space><DollarOutlined /><span>Subscription — {subTarget?.name}</span></Space>}
        open={!!subTarget}
        onOk={handleRecordPayment}
        onCancel={() => setSubTarget(null)}
        confirmLoading={savingPayment}
        okText="Record Payment"
        width={560}
        destroyOnClose
      >
        {subTarget && (
          <Alert
            style={{ marginBottom: 16 }}
            type={subTarget.subscriptionActive ? 'success' : 'warning'}
            showIcon
            message={
              subTarget.subscriptionActive
                ? `Active until ${dayjs(subTarget.subscriptionExpiryDate).format('DD MMM YYYY')}`
                : subTarget.subscriptionExpiryDate
                  ? `Expired on ${dayjs(subTarget.subscriptionExpiryDate).format('DD MMM YYYY')} — this boutique is view-only`
                  : 'No subscription set — this boutique is view-only'
            }
          />
        )}

        <Text strong>Record an offline payment</Text>
        <Form form={subForm} layout="vertical" style={{ marginTop: 12 }}>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item
              name="amount"
              label="Amount (₹)"
              rules={[{ required: true, message: 'Enter the amount' }]}
              style={{ flex: 1 }}
            >
              <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
            <Form.Item name="paidOn" label="Paid on" rules={[{ required: true }]} style={{ flex: 1 }}>
              <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
            </Form.Item>
            <Form.Item
              name="extendsTo"
              label="Extend subscription to"
              rules={[{ required: true, message: 'Pick the new expiry' }]}
              style={{ flex: 1 }}
            >
              <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
            </Form.Item>
          </Space>
          <Space style={{ display: 'flex' }} align="start">
            <Form.Item name="method" label="Method (optional)" style={{ flex: 1 }}>
              <Input placeholder="Cash / UPI / Bank" />
            </Form.Item>
            <Form.Item name="note" label="Note (optional)" style={{ flex: 2 }}>
              <Input placeholder="e.g. 1 year renewal" />
            </Form.Item>
          </Space>
        </Form>

        <details style={{ marginBottom: 8 }}>
          <summary style={{ cursor: 'pointer', color: '#888', fontSize: 13 }}>
            Correct expiry without recording a payment
          </summary>
          <Space style={{ marginTop: 8 }}>
            <DatePicker
              format="DD MMM YYYY"
              defaultValue={subTarget?.subscriptionExpiryDate ? dayjs(subTarget.subscriptionExpiryDate) : undefined}
              onChange={handleSetExpiry}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>Pick a date to set it directly</Text>
          </Space>
        </details>

        <Divider style={{ margin: '12px 0' }} />
        <Text strong>Payment history</Text>
        <List
          size="small"
          loading={payLoading}
          locale={{ emptyText: 'No payments recorded yet' }}
          dataSource={payments}
          style={{ marginTop: 8, maxHeight: 220, overflow: 'auto' }}
          renderItem={(p) => (
            <List.Item>
              <List.Item.Meta
                title={`₹${p.amount.toLocaleString('en-IN')} — ${dayjs(p.paidOn).format('DD MMM YYYY')}${p.method ? ` (${p.method})` : ''}`}
                description={
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Extended to {dayjs(p.extendsTo).format('DD MMM YYYY')}{p.note ? ` · ${p.note}` : ''}
                  </Text>
                }
              />
            </List.Item>
          )}
        />
      </Modal>

      {/* After activation: review + send a WhatsApp welcome to the owner */}
      <Modal
        title={<Space><WhatsAppOutlined style={{ color: '#25D366' }} /><span>Send welcome message</span></Space>}
        open={!!welcomeTarget}
        onCancel={() => setWelcomeTarget(null)}
        footer={[
          <Button key="skip" onClick={() => setWelcomeTarget(null)}>Skip</Button>,
          <Button
            key="wa"
            type="primary"
            icon={<WhatsAppOutlined />}
            style={{ background: '#25D366', borderColor: '#25D366' }}
            onClick={() => {
              if (!welcomeTarget) return
              const text = welcomeMessage(welcomeTarget.name, welcomeTarget.boutique, welcomeTarget.expiry)
              window.open(whatsappLink(welcomeTarget.mobile, text), '_blank', 'noopener')
              setWelcomeTarget(null)
            }}
          >
            Open WhatsApp
          </Button>,
        ]}
      >
        {welcomeTarget && (
          <>
            <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
              Activated. Message <Text strong>{welcomeTarget.name}</Text> ({welcomeTarget.mobile}) to welcome them —
              WhatsApp opens with this draft so you can review and send it:
            </Text>
            <div style={{ background: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: 8, padding: 12, whiteSpace: 'pre-wrap', fontSize: 13 }}>
              {welcomeMessage(welcomeTarget.name, welcomeTarget.boutique, welcomeTarget.expiry)}
            </div>
          </>
        )}
      </Modal>
    </>
  )
}
