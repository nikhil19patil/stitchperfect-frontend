import { useEffect, useState } from 'react'
import {
  Card, Table, Button, Space, Tag, Typography, message, Modal, Form, Input, Select, Alert, Popconfirm, Tooltip, Radio,
} from 'antd'
import { ShopOutlined, PlusOutlined, EditOutlined, StopOutlined, CheckCircleOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { getAllBoutiques, createBoutique, updateBoutique } from '../api/boutiques'
import { getAllStaff } from '../api/users'
import { useAuth } from '../context/AuthContext'
import type { Boutique, UserResponse } from '../types'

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

  const fetchData = async () => {
    setLoading(true)
    try {
      const [list, users] = await Promise.all([getAllBoutiques(), getAllStaff()])
      setBoutiques(list)
      setStaff(users.filter((u) => u.status === 'active'))
    } catch {
      message.error('Failed to load boutiques')
    } finally {
      setLoading(false)
    }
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
      title: 'Actions',
      width: 320,
      render: (_, b) => (
        <Space wrap>
          {b.uid === auth.boutiqueUid ? (
            <Tag color="purple">Current</Tag>
          ) : (
            <Button size="small" disabled={b.status !== 'active'} onClick={() => switchBoutique(b)}>
              Switch to this
            </Button>
          )}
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
            <Input placeholder="e.g. Nupur Designer Studio — Wakad" autoFocus />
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
    </>
  )
}
