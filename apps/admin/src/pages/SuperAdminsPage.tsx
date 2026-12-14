import { useEffect, useState } from 'react'
import {
  Card, Table, Button, Space, Tag, Typography, message, Modal, Form, Select, Alert, Popconfirm, Tooltip,
} from 'antd'
import { CrownOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { getSuperAdmins, promoteSuperAdmin, revokeSuperAdmin } from '../api/superAdmins'
import { getAllStaff } from '../api/users'
import { useAuth } from '../context/AuthContext'
import type { SuperAdmin, UserResponse } from '../types'

const { Title, Text } = Typography

/**
 * Super admin management — SUPER ADMIN only.
 * Super admin is a platform-level flag, not a boutique role: it grants access to
 * every boutique plus the boutique module itself. The backend refuses to remove
 * the last one, so the platform can never be left without an administrator.
 */
export const SuperAdminsPage: React.FC = () => {
  const { auth } = useAuth()
  const [admins, setAdmins] = useState<SuperAdmin[]>([])
  const [staff, setStaff] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const fetchData = async () => {
    setLoading(true)
    try {
      const [list, users] = await Promise.all([getSuperAdmins(), getAllStaff()])
      setAdmins(list)
      setStaff(users.filter((u) => u.status === 'active'))
    } catch {
      message.error('Failed to load super admins')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handlePromote = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      const res = await promoteSuperAdmin(values.userUid)
      message.success(res?.message ?? 'Super admin granted')
      setAddOpen(false)
      form.resetFields()
      fetchData()
    } catch (err: any) {
      if (err?.errorFields) return
      message.error(err.response?.data?.message ?? 'Failed to grant super admin')
    } finally {
      setSaving(false)
    }
  }

  const handleRevoke = async (admin: SuperAdmin) => {
    try {
      const res = await revokeSuperAdmin(admin.uid)
      message.success(res?.message ?? 'Super admin revoked')
      // Revoking your own flag removes access to this page — send yourself back to the start.
      if (admin.isSelf) {
        window.location.href = '/'
        return
      }
      fetchData()
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to revoke super admin')
    }
  }

  if (!auth?.isSuperAdmin) {
    return <Alert type="warning" showIcon message="Super admin access required" />
  }

  const isLastOne = admins.length <= 1
  const existingUids = new Set(admins.map((a) => a.uid))
  const candidates = staff.filter((u) => !existingUids.has(u.uid))

  const columns: ColumnsType<SuperAdmin> = [
    {
      title: 'Super Admin',
      render: (_, a) => (
        <Space>
          <CrownOutlined style={{ color: '#7c3aed' }} />
          <div>
            <div>
              <strong>{a.name}</strong>
              {a.isSelf && <Tag color="purple" style={{ marginLeft: 8 }}>You</Tag>}
            </div>
            <Text type="secondary" style={{ fontSize: 12 }}>{a.mobile}</Text>
            {a.email && (
              <div><Text type="secondary" style={{ fontSize: 11 }}>{a.email}</Text></div>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 100,
      render: (status) => <Tag color={status === 'active' ? 'green' : 'default'}>{status}</Tag>,
    },
    {
      title: 'Actions',
      width: 160,
      render: (_, a) => (
        <Popconfirm
          title={a.isSelf ? 'Remove your own super admin access?' : `Remove super admin from ${a.name}?`}
          description={
            a.isSelf
              ? 'You will immediately lose access to boutique management and all other boutiques.'
              : 'They keep their boutique roles, but lose platform-wide access.'
          }
          okText="Revoke"
          okType="danger"
          disabled={isLastOne}
          onConfirm={() => handleRevoke(a)}
        >
          <Tooltip title={isLastOne ? 'The last super admin cannot be removed' : undefined}>
            <Button size="small" danger icon={<DeleteOutlined />} disabled={isLastOne}>
              Revoke
            </Button>
          </Tooltip>
        </Popconfirm>
      ),
    },
  ]

  return (
    <>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Super Admins</Title>
          <Text type="secondary">Platform-wide access to every boutique, plus boutique creation and management</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setAddOpen(true) }}>
          Grant Super Admin
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Super admin is not a boutique role"
        description="Boutique roles grant permissions inside one boutique. Super admin spans all boutiques and unlocks the Boutiques module. Keep the number of super admins small — and at least one always remains, by design."
      />

      <Card>
        <Table
          columns={columns}
          dataSource={admins}
          rowKey="uid"
          loading={loading}
          pagination={false}
        />
      </Card>

      <Modal
        title={<Space><CrownOutlined /><span>Grant Super Admin</span></Space>}
        open={addOpen}
        onOk={handlePromote}
        onCancel={() => setAddOpen(false)}
        confirmLoading={saving}
        okText="Grant"
        destroyOnClose
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          This gives the selected staff member full access to every boutique's data
          and the ability to create, rename, enable, and disable boutiques.
        </Text>
        <Form form={form} layout="vertical">
          <Form.Item
            name="userUid"
            label="Staff member"
            rules={[{ required: true, message: 'Select a staff member' }]}
          >
            <Select
              showSearch
              placeholder="Search by name or mobile"
              optionFilterProp="label"
              options={candidates.map((u) => ({ value: u.uid, label: `${u.name} (${u.mobile})` }))}
              notFoundContent="No eligible staff members"
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
