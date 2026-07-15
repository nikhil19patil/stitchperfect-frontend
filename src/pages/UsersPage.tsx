import { useEffect, useState } from 'react'
import {
  Card, Table, Select, Button, Space, Tag, Typography, message, Popconfirm,
  Tooltip, Empty, Modal, Form, Input,
} from 'antd'
import { UserOutlined, PlusOutlined, DeleteOutlined, LockOutlined, SearchOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { getAllUsers, resetUserPassword } from '../api/users'
import { getRoles, getRolesForUser, assignRoleToUser, removeRoleFromUser } from '../api/roles'
import { useAuth } from '../context/AuthContext'
import type { UserResponse, Role, RoleUser } from '../types'

const { Title, Text } = Typography

interface UserRow extends UserResponse {
  assignments: RoleUser[]
}

export const UsersPage: React.FC = () => {
  const { auth } = useAuth()
  const [users, setUsers] = useState<UserRow[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(false)
  const [assigningUid, setAssigningUid] = useState<string | null>(null)
  const [selectedRole, setSelectedRole] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null)
  const [resetLoading, setResetLoading] = useState(false)
  const [resetForm] = Form.useForm()

  const fetchData = async () => {
    if (!auth?.boutiqueUid) return
    setLoading(true)
    try {
      const [userList, roleList] = await Promise.all([
        getAllUsers(),
        getRoles(auth.boutiqueUid),
      ])
      setRoles(roleList)

      const withAssignments = await Promise.all(
        userList.map(async (u) => {
          try {
            const assignments = await getRolesForUser(u.uid)
            return { ...u, assignments: assignments.filter((a) => a.boutiqueUid === auth.boutiqueUid) }
          } catch {
            return { ...u, assignments: [] }
          }
        })
      )
      setUsers(withAssignments)
    } catch {
      message.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [auth?.boutiqueUid])

  const handleAssign = async (userUid: string) => {
    const roleUid = selectedRole[userUid]
    if (!roleUid || !auth?.boutiqueUid) return
    try {
      await assignRoleToUser(roleUid, userUid, auth.boutiqueUid)
      message.success('Role assigned')
      setAssigningUid(null)
      setSelectedRole((prev) => ({ ...prev, [userUid]: '' }))
      fetchData()
    } catch (err: any) {
      message.error(err.response?.data?.error ?? 'Failed to assign role')
    }
  }

  const handleRemove = async (userUid: string, roleUid: string, roleName: string) => {
    if (!auth?.boutiqueUid) return
    try {
      await removeRoleFromUser(roleUid, userUid, auth.boutiqueUid)
      message.success(`Removed role "${roleName}"`)
      fetchData()
    } catch (err: any) {
      message.error(err.response?.data?.error ?? 'Failed to remove role')
    }
  }

  const handleResetPassword = async () => {
    if (!resetTarget) return
    try {
      const values = await resetForm.validateFields()
      setResetLoading(true)
      await resetUserPassword(resetTarget.uid, values.newPassword)
      message.success(`Password reset for ${resetTarget.name}`)
      setResetTarget(null)
      resetForm.resetFields()
    } catch (err: any) {
      if (err?.errorFields) return // form validation error, do nothing
      message.error(err.response?.data?.message ?? 'Failed to reset password')
    } finally {
      setResetLoading(false)
    }
  }

  // Assigned role names, sorted + joined — used for both display sort and grouping.
  const roleNamesOf = (record: UserRow) =>
    record.assignments
      .map((a) => roles.find((r) => r.uid === a.roleUid)?.name ?? a.roleUid)
      .sort((x, y) => x.localeCompare(y))
      .join(', ')
      .toLowerCase()

  const q = search.trim().toLowerCase()
  const filteredUsers = q
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          (u.mobile ?? '').toLowerCase().includes(q)
      )
    : users

  const columns: ColumnsType<UserRow> = [
    {
      title: 'User',
      render: (_, record) => (
        <Space>
          <UserOutlined style={{ color: '#1677ff' }} />
          <div>
            <div><strong>{record.name}</strong></div>
            <Text type="secondary" style={{ fontSize: 12 }}>{record.mobile}</Text>
            {record.email && (
              <div><Text type="secondary" style={{ fontSize: 11 }}>{record.email}</Text></div>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 100,
      filters: [
        { text: 'Active', value: 'active' },
        { text: 'Inactive', value: 'inactive' },
      ],
      onFilter: (value, record) => record.status === value,
      render: (status) => (
        <Tag color={status === 'active' ? 'green' : 'default'}>{status}</Tag>
      ),
    },
    {
      title: 'Assigned Roles',
      sorter: (a, b) => roleNamesOf(a).localeCompare(roleNamesOf(b)),
      render: (_, record) => {
        if (record.assignments.length === 0) {
          return <Text type="secondary">No roles assigned</Text>
        }
        return (
          <Space wrap>
            {record.assignments.map((a) => {
              const role = roles.find((r) => r.uid === a.roleUid)
              return (
                <Tag
                  key={a.roleUid}
                  closable
                  color="blue"
                  onClose={(e) => { e.preventDefault() }}
                >
                  <Space size={4}>
                    {role?.name ?? a.roleUid}
                    <Popconfirm
                      title={`Remove role "${role?.name}"?`}
                      onConfirm={() => handleRemove(record.uid, a.roleUid, role?.name ?? '')}
                      okText="Remove"
                      okType="danger"
                    >
                      <DeleteOutlined style={{ cursor: 'pointer', color: '#ff4d4f' }} />
                    </Popconfirm>
                  </Space>
                </Tag>
              )
            })}
          </Space>
        )
      },
    },
    {
      title: 'Assign Role',
      width: 280,
      render: (_, record) => {
        const assignedUids = record.assignments.map((a) => a.roleUid)
        const available = roles.filter((r) => !assignedUids.includes(r.uid))

        if (available.length === 0) {
          return <Text type="secondary" style={{ fontSize: 12 }}>All roles assigned</Text>
        }

        return assigningUid === record.uid ? (
          <Space>
            <Select
              size="small"
              style={{ width: 160 }}
              placeholder="Select role"
              value={selectedRole[record.uid] || undefined}
              onChange={(v) => setSelectedRole((prev) => ({ ...prev, [record.uid]: v }))}
              options={available.map((r) => ({ value: r.uid, label: r.name }))}
            />
            <Button size="small" type="primary" onClick={() => handleAssign(record.uid)}>
              Assign
            </Button>
            <Button size="small" onClick={() => setAssigningUid(null)}>Cancel</Button>
          </Space>
        ) : (
          <Tooltip title="Assign a role to this user">
            <Button
              size="small"
              icon={<PlusOutlined />}
              onClick={() => setAssigningUid(record.uid)}
            >
              Assign Role
            </Button>
          </Tooltip>
        )
      },
    },
    {
      title: 'Actions',
      width: 140,
      render: (_, record) => (
        <Tooltip title="Set a new password for this user">
          <Button
            size="small"
            icon={<LockOutlined />}
            onClick={() => {
              setResetTarget(record)
              resetForm.resetFields()
            }}
          >
            Reset Password
          </Button>
        </Tooltip>
      ),
    },
  ]

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Users</Title>
        <Text type="secondary">{auth?.boutiqueName} — manage users, assign roles, and reset passwords</Text>
      </div>

      <Card>
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Search by name or mobile…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 320, marginBottom: 16 }}
        />
        {users.length === 0 && !loading ? (
          <Empty description="No users found" />
        ) : (
          <Table
            columns={columns}
            dataSource={filteredUsers}
            rowKey="uid"
            loading={loading}
            pagination={{ pageSize: 20 }}
            scroll={{ x: 900 }}
            locale={{ emptyText: q ? 'No users match your search' : 'No users found' }}
          />
        )}
      </Card>

      {/* Reset Password Modal */}
      <Modal
        title={
          <Space>
            <LockOutlined />
            <span>Reset Password — {resetTarget?.name}</span>
          </Space>
        }
        open={!!resetTarget}
        onOk={handleResetPassword}
        onCancel={() => { setResetTarget(null); resetForm.resetFields() }}
        confirmLoading={resetLoading}
        okText="Set Password"
        destroyOnClose
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          Set a new login password for <strong>{resetTarget?.name}</strong> ({resetTarget?.mobile}).
          They can change it later from their profile.
        </Text>
        <Form form={resetForm} layout="vertical">
          <Form.Item
            name="newPassword"
            label="New Password"
            rules={[
              { required: true, message: 'Please enter a password' },
              { min: 6, message: 'Password must be at least 6 characters' },
            ]}
          >
            <Input.Password placeholder="Minimum 6 characters" autoFocus />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Confirm Password"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Please confirm the password' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve()
                  }
                  return Promise.reject(new Error('Passwords do not match'))
                },
              }),
            ]}
          >
            <Input.Password placeholder="Re-enter password" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}
