import { useEffect, useState } from 'react'
import {
  Card, Button, Space, Typography, Input, message, Spin, Breadcrumb, Divider, Alert,
} from 'antd'
import { ArrowLeftOutlined, SaveOutlined, EditOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { getRole, updateRoleName, setRolePermissions } from '../api/roles'
import { PermissionMatrix } from '../components/PermissionMatrix'
import type { Role, Permission } from '../types'

const { Title, Text } = Typography

export const RoleDetailPage: React.FC = () => {
  const { uid } = useParams<{ uid: string }>()
  const navigate = useNavigate()

  const [role, setRole] = useState<Role | null>(null)
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  const [editingName, setEditingName] = useState(false)
  const [nameValue, setNameValue] = useState('')
  const [nameSaving, setNameSaving] = useState(false)

  useEffect(() => {
    if (!uid) return
    setLoading(true)
    getRole(uid)
      .then((r) => {
        setRole(r)
        setPermissions(r.permissions)
        setNameValue(r.name)
      })
      .catch(() => message.error('Failed to load role'))
      .finally(() => setLoading(false))
  }, [uid])

  const handlePermissionChange = (updated: Permission[]) => {
    setPermissions(updated)
    setDirty(true)
  }

  const handleSave = async () => {
    if (!uid) return
    setSaving(true)
    try {
      await setRolePermissions(uid, permissions)
      message.success('Permissions saved')
      setDirty(false)
    } catch (err: any) {
      message.error(err.response?.data?.error ?? 'Failed to save permissions')
    } finally {
      setSaving(false)
    }
  }

  const handleNameSave = async () => {
    if (!uid || !nameValue.trim()) return
    setNameSaving(true)
    try {
      const updated = await updateRoleName(uid, nameValue.trim())
      setRole(updated)
      setEditingName(false)
      message.success('Role renamed')
    } catch (err: any) {
      message.error(err.response?.data?.error ?? 'Failed to rename role')
    } finally {
      setNameSaving(false)
    }
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 80 }}><Spin size="large" /></div>
  }

  if (!role) {
    return <Alert message="Role not found" type="error" />
  }

  return (
    <>
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link to="/roles">Roles</Link> },
          { title: role.name },
        ]}
      />

      <Card>
        {/* Role name header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/roles')} style={{ flexShrink: 0 }} />
          {editingName ? (
            <Space wrap>
              <Input
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                size="large"
                style={{ width: '100%', minWidth: 180, maxWidth: 260 }}
                onPressEnter={handleNameSave}
                autoFocus
              />
              <Button
                icon={<CheckOutlined />}
                type="primary"
                onClick={handleNameSave}
                loading={nameSaving}
              />
              <Button
                icon={<CloseOutlined />}
                onClick={() => { setEditingName(false); setNameValue(role.name) }}
              />
            </Space>
          ) : (
            <Space align="center" style={{ flexWrap: 'wrap' }}>
              <Title level={4} style={{ margin: 0 }}>{role.name}</Title>
              <Button
                icon={<EditOutlined />}
                size="small"
                type="text"
                onClick={() => setEditingName(true)}
              />
            </Space>
          )}
        </div>

        <Divider style={{ margin: '0 0 20px' }} />

        <div style={{ marginBottom: 12 }}>
          <Text type="secondary">
            Check the permissions this role should have. Column headers toggle the entire column;
            row labels toggle the entire row.
          </Text>
        </div>

        <PermissionMatrix permissions={permissions} onChange={handlePermissionChange} />

        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
          <Space>
            {dirty && <Text type="warning">Unsaved changes</Text>}
            <Button
              type="primary"
              icon={<SaveOutlined />}
              onClick={handleSave}
              loading={saving}
              disabled={!dirty}
            >
              Save Permissions
            </Button>
          </Space>
        </div>
      </Card>
    </>
  )
}
