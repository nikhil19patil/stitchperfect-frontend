import { useEffect, useState } from 'react'
import {
  Card, Table, Select, Button, Space, Tag, Typography, message, Popconfirm,
  Tooltip, Empty, Modal, Form, Input,
} from 'antd'
import { UserOutlined, PlusOutlined, DeleteOutlined, LockOutlined, SearchOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { getAllUsers, resetUserPassword, createStaff, addExistingStaff, removeFromBoutique } from '../api/users'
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

  // Add-user modal state
  const [addOpen, setAddOpen] = useState(false)
  const [addLoading, setAddLoading] = useState(false)
  const [addForm] = Form.useForm()

  // Add-existing-user modal state
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkLoading, setLinkLoading] = useState(false)
  const [linkForm] = Form.useForm()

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

  const handleAddUser = async () => {
    try {
      const values = await addForm.validateFields()
      setAddLoading(true)
      const res = await createStaff({
        name: values.name.trim(),
        mobile: values.mobile.trim(),
        password: values.password || undefined,
        email: values.email?.trim() || undefined,
        roleUid: values.roleUid,
      })
      // The server says whether it created a new account or reused an existing person.
      message.success(res?.message ?? `${values.name.trim()} added to ${auth?.boutiqueName}`)
      setAddOpen(false)
      addForm.resetFields()
      fetchData()
    } catch (err: any) {
      if (err?.errorFields) return
      message.error(err.response?.data?.message ?? 'Failed to add user')
    } finally {
      setAddLoading(false)
    }
  }

  const handleAddExisting = async () => {
    try {
      const values = await linkForm.validateFields()
      setLinkLoading(true)
      const res = await addExistingStaff(values.mobile.trim(), values.roleUid || undefined)
      message.success(res?.message ?? 'User added to this boutique')
      setLinkOpen(false)
      linkForm.resetFields()
      fetchData()
    } catch (err: any) {
      if (err?.errorFields) return
      message.error(err.response?.data?.message ?? 'Failed to add user')
    } finally {
      setLinkLoading(false)
    }
  }

  const handleRemoveFromBoutique = async (record: UserRow) => {
    try {
      await removeFromBoutique(record.uid)
      message.success(`${record.name} removed from ${auth?.boutiqueName}`)
      fetchData()
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to remove from boutique')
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
          <UserOutlined style={{ color: record.canLogIn ? '#1677ff' : '#bbb' }} />
          <div>
            <div>
              <strong>{record.name}</strong>
              {record.isSuperAdmin && (
                <Tooltip title="Super admins reach every boutique regardless of the roles below.">
                  <Tag color="purple" style={{ marginLeft: 8 }}>Super Admin</Tag>
                </Tooltip>
              )}
              {record.isCustomer && !record.isSuperAdmin && <Tag style={{ marginLeft: 8 }}>Customer</Tag>}
              {!record.canLogIn && (
                <Tooltip title="No password set — they cannot sign in yet. Use Reset Password to give them one.">
                  <Tag color="orange">No login</Tag>
                </Tooltip>
              )}
            </div>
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
          return record.isSuperAdmin ? (
            <Text type="secondary">
              No roles here — <Text type="secondary" strong>full access as super admin</Text>
            </Text>
          ) : (
            <Text type="secondary">No roles assigned</Text>
          )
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
                      description={
                        record.isSuperAdmin
                          ? 'They are a super admin, so they keep full access to this boutique either way. Revoke super admin to remove it.'
                          : undefined
                      }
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
      width: 260,
      render: (_, record) => (
        <Space wrap>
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
          <Popconfirm
            title={`Remove ${record.name} from ${auth?.boutiqueName}?`}
            description={
              record.isSuperAdmin
                ? 'They will no longer be listed here, but as a super admin they still reach every boutique. Revoke super admin to change that.'
                : 'They lose their roles and disappear from this boutique. Their account and past orders are kept, and you can add them back by mobile.'
            }
            okText="Remove"
            okType="danger"
            onConfirm={() => handleRemoveFromBoutique(record)}
          >
            <Button size="small" danger icon={<DeleteOutlined />}>Remove</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Users</Title>
          <Text type="secondary">
            {auth?.boutiqueName} — everyone in this boutique. Assign a role and set a password to turn a customer into staff.
          </Text>
        </div>
        <Space wrap>
          <Button
            icon={<UserOutlined />}
            disabled={roles.length === 0}
            onClick={() => { linkForm.resetFields(); setLinkOpen(true) }}
          >
            Add Existing User
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            disabled={roles.length === 0}
            onClick={() => { addForm.resetFields(); setAddOpen(true) }}
          >
            Add User
          </Button>
        </Space>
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

      {/* Add Existing User Modal */}
      <Modal
        title={<Space><UserOutlined /><span>Add Existing User</span></Space>}
        open={linkOpen}
        onOk={handleAddExisting}
        onCancel={() => { setLinkOpen(false); linkForm.resetFields() }}
        confirmLoading={linkLoading}
        okText="Add to Boutique"
        destroyOnClose
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          For someone who already exists in the system — a customer or staff member of
          another boutique. Their existing account is reused, never duplicated, so they
          keep one login and pick a boutique when they sign in. Leave the role empty to
          add them as a customer only.
        </Text>
        <Form form={linkForm} layout="vertical">
          <Form.Item
            name="mobile"
            label="Mobile Number"
            rules={[
              { required: true, message: 'Enter their mobile number' },
              { pattern: /^[0-9]{10}$/, message: 'Must be exactly 10 digits' },
            ]}
          >
            <Input placeholder="10-digit mobile" maxLength={10} autoFocus />
          </Form.Item>
          <Form.Item
            name="roleUid"
            label="Role in this boutique"
            extra="Optional — leave empty to add them as a customer with no access"
          >
            <Select
              allowClear
              placeholder="No role (customer only)"
              options={roles.map((r) => ({ value: r.uid, label: r.name }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Add User Modal */}
      <Modal
        title={<Space><UserOutlined /><span>Add User to {auth?.boutiqueName}</span></Space>}
        open={addOpen}
        onOk={handleAddUser}
        onCancel={() => { setAddOpen(false); addForm.resetFields() }}
        confirmLoading={addLoading}
        okText="Add User"
        destroyOnClose
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          Creates a login for this boutique's team. They sign in with their mobile
          number. If that number already belongs to someone — for example a person who
          works at another boutique — they are added here instead of being duplicated,
          and keep their existing password.
        </Text>
        <Form form={addForm} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true, message: 'Enter a name' }]}>
            <Input placeholder="e.g. Priya Sharma" autoFocus />
          </Form.Item>
          <Form.Item
            name="mobile"
            label="Mobile Number"
            rules={[
              { required: true, message: 'Enter a mobile number' },
              { pattern: /^[0-9]{10}$/, message: 'Must be exactly 10 digits' },
            ]}
          >
            <Input placeholder="10-digit mobile — used to log in" maxLength={10} />
          </Form.Item>
          <Form.Item
            name="password"
            label="Password"
            extra="Only needed for someone new. If this number already has an account, they keep the password they already use."
            rules={[{ min: 6, message: 'At least 6 characters' }]}
          >
            <Input.Password placeholder="Minimum 6 characters" />
          </Form.Item>
          <Form.Item name="email" label="Email (optional)">
            <Input placeholder="name@example.com" />
          </Form.Item>
          <Form.Item name="roleUid" label="Role" rules={[{ required: true, message: 'Select a role' }]}>
            <Select
              placeholder="Select a role"
              options={roles.map((r) => ({ value: r.uid, label: r.name }))}
            />
          </Form.Item>
        </Form>
      </Modal>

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
