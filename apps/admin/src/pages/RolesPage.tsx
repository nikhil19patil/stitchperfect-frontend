import { useEffect, useState } from 'react'
import {
  Card, Table, Button, Space, Tag, Typography, Modal, Form, Input,
  Popconfirm, message, Tooltip,
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { useNavigate } from 'react-router-dom'
import { getRoles, createRole, deleteRole } from '../api/roles'
import { PermissionMatrix } from '../components/PermissionMatrix'
import { useAuth } from '../context/AuthContext'
import { isSelfOnlyRole } from '../types'
import type { Role, Permission } from '../types'

const { Title, Text } = Typography

const ACTION_COLORS: Record<string, string> = {
  view: 'blue', add: 'green', edit: 'orange', delete: 'red',
}

export const RolesPage: React.FC = () => {
  const navigate = useNavigate()
  const { auth } = useAuth()
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [newPermissions, setNewPermissions] = useState<Permission[]>([])
  const [form] = Form.useForm()

  const fetchRoles = async () => {
    if (!auth?.boutiqueUid) return
    setLoading(true)
    try {
      const data = await getRoles(auth.boutiqueUid)
      setRoles(data)
    } catch {
      message.error('Failed to load roles')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchRoles() }, [auth?.boutiqueUid])

  const handleCreate = async (values: { name: string }) => {
    if (!auth?.boutiqueUid) return
    setCreateLoading(true)
    try {
      await createRole(values.name, auth.boutiqueUid, newPermissions)
      message.success(`Role "${values.name}" created`)
      setCreateOpen(false)
      form.resetFields()
      setNewPermissions([])
      fetchRoles()
    } catch (err: any) {
      message.error(err.response?.data?.error ?? 'Failed to create role')
    } finally {
      setCreateLoading(false)
    }
  }

  const handleDelete = async (uid: string, name: string) => {
    try {
      await deleteRole(uid)
      message.success(`Role "${name}" deleted`)
      fetchRoles()
    } catch (err: any) {
      message.error(err.response?.data?.error ?? 'Cannot delete role (users may still be assigned)')
    }
  }

  const columns: ColumnsType<Role> = [
    {
      title: 'Role Name',
      dataIndex: 'name',
      render: (name) => (
        <Space>
          <SafetyCertificateOutlined style={{ color: '#1677ff' }} />
          <strong>{name}</strong>
        </Space>
      ),
    },
    {
      title: 'Permissions',
      dataIndex: 'permissions',
      render: (perms: Permission[]) => {
        if (!perms?.length) return <Text type="secondary">No permissions</Text>
        // A customer-style role reads as a single statement, not a permission list.
        if (isSelfOnlyRole(perms)) {
          return <Tag color="green">Own records only</Tag>
        }
        const grouped: Record<string, string[]> = {}
        perms.forEach(({ feature, action }) => {
          if (!grouped[feature]) grouped[feature] = []
          grouped[feature].push(action)
        })
        return (
          <Space wrap size={4}>
            {Object.entries(grouped).map(([feature, actions]) => (
              <span key={feature}>
                <Text type="secondary" style={{ fontSize: 12 }}>{feature}: </Text>
                {actions.map((a) => (
                  <Tag key={a} color={ACTION_COLORS[a]} style={{ marginRight: 2, fontSize: 11 }}>{a}</Tag>
                ))}
              </span>
            ))}
          </Space>
        )
      },
    },
    {
      title: 'Actions',
      width: 120,
      render: (_, record) => (
        <Space>
          <Tooltip title="Edit permissions">
            <Button
              icon={<EditOutlined />}
              size="small"
              onClick={() => navigate(`/roles/${record.uid}`)}
            />
          </Tooltip>
          <Popconfirm
            title={`Delete role "${record.name}"?`}
            description="This will fail if users are still assigned."
            onConfirm={() => handleDelete(record.uid, record.name)}
            okText="Delete"
            okType="danger"
          >
            <Tooltip title="Delete role">
              <Button icon={<DeleteOutlined />} size="small" danger />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Roles & Permissions</Title>
          <Text type="secondary">{auth?.boutiqueName}</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          New Role
        </Button>
      </div>

      <Card>
        <Table
          columns={columns}
          dataSource={roles}
          rowKey="uid"
          loading={loading}
          pagination={false}
          scroll={{ x: 600 }}
          onRow={(record) => ({ onDoubleClick: () => navigate(`/roles/${record.uid}`) })}
        />
      </Card>

      <Modal
        title="Create New Role"
        open={createOpen}
        onCancel={() => { setCreateOpen(false); form.resetFields(); setNewPermissions([]) }}
        footer={null}
        style={{ maxWidth: 700 }}
        width="95%"
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item
            name="name"
            label="Role Name"
            rules={[{ required: true, message: 'Enter a role name' }]}
          >
            <Input placeholder="e.g. Staff, Manager, Viewer" size="large" />
          </Form.Item>

          <Form.Item label="Permissions">
            <PermissionMatrix permissions={newPermissions} onChange={setNewPermissions} />
          </Form.Item>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => { setCreateOpen(false); form.resetFields(); setNewPermissions([]) }}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit" loading={createLoading}>
              Create Role
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  )
}
