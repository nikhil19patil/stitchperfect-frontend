import { Table, Checkbox, Alert, Card, Typography, Space } from 'antd'
import { UserOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { FEATURES, ALL_ACTIONS, SELF_FEATURE, SELF_PERMISSION, isSelfOnlyRole } from '../types'
import type { Permission, Action } from '../types'

const { Text } = Typography

interface Props {
  permissions: Permission[]
  onChange: (permissions: Permission[]) => void
  readonly?: boolean
}

export const PermissionMatrix: React.FC<Props> = ({ permissions, onChange, readonly = false }) => {
  const selfOnly = isSelfOnlyRole(permissions)
  const hasPermission = (feature: string, action: string) =>
    permissions.some((p) => p.feature === feature && p.action === action)

  /**
   * "Own records only" is exclusive: turning it on clears everything else, and ticking
   * any boutique-wide box turns it off. The two express opposite intents and the server
   * refuses a role that holds both, so the UI never lets you build one.
   */
  const toggleSelfOnly = () => {
    if (readonly) return
    onChange(selfOnly ? [] : [SELF_PERMISSION])
  }

  const withoutSelf = (perms: Permission[]) => perms.filter((p) => p.feature !== SELF_FEATURE)

  const toggle = (feature: string, action: Action) => {
    if (readonly) return
    const exists = hasPermission(feature, action)
    if (exists) {
      onChange(permissions.filter((p) => !(p.feature === feature && p.action === action)))
    } else {
      onChange([...withoutSelf(permissions), { feature: feature as any, action }])
    }
  }

  const toggleRow = (feature: string, actions: Action[]) => {
    if (readonly) return
    const allChecked = actions.every((a) => hasPermission(feature, a))
    const filtered = permissions.filter((p) => p.feature !== feature)
    if (allChecked) {
      onChange(filtered)
    } else {
      onChange([...withoutSelf(filtered), ...actions.map((a) => ({ feature: feature as any, action: a }))])
    }
  }

  const toggleColumn = (action: Action) => {
    if (readonly) return
    const applicableFeatures = FEATURES.filter((f) => f.actions.includes(action))
    const allChecked = applicableFeatures.every((f) => hasPermission(f.key, action))
    if (allChecked) {
      onChange(permissions.filter((p) => p.action !== action))
    } else {
      const toAdd = applicableFeatures
        .filter((f) => !hasPermission(f.key, action))
        .map((f) => ({ feature: f.key, action }))
      onChange([...withoutSelf(permissions), ...toAdd])
    }
  }

  const columns: ColumnsType<(typeof FEATURES)[number]> = [
    {
      title: 'Feature',
      dataIndex: 'label',
      width: 200,
      render: (label, record) => {
        const allChecked = record.actions.every((a) => hasPermission(record.key, a))
        const anyChecked = record.actions.some((a) => hasPermission(record.key, a))
        return (
          <Checkbox
            checked={allChecked}
            indeterminate={!allChecked && anyChecked}
            onChange={() => toggleRow(record.key, record.actions)}
            disabled={readonly}
          >
            <strong>{label}</strong>
          </Checkbox>
        )
      },
    },
    ...ALL_ACTIONS.map((action) => ({
      title: (
        <Checkbox
          checked={FEATURES.filter((f) => f.actions.includes(action)).every((f) =>
            hasPermission(f.key, action)
          )}
          onChange={() => toggleColumn(action)}
          disabled={readonly}
        >
          {action.charAt(0).toUpperCase() + action.slice(1)}
        </Checkbox>
      ),
      key: action,
      width: 100,
      align: 'center' as const,
      render: (_: unknown, record: (typeof FEATURES)[number]) => {
        if (!record.actions.includes(action)) {
          return <span style={{ color: '#d9d9d9' }}>—</span>
        }
        return (
          <Checkbox
            checked={hasPermission(record.key, action)}
            onChange={() => toggle(record.key, action)}
            disabled={readonly}
          />
        )
      },
    })),
  ]

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card size="small" style={{ background: selfOnly ? '#f6ffed' : undefined }}>
        <Checkbox checked={selfOnly} onChange={toggleSelfOnly} disabled={readonly}>
          <Space size={6}>
            <UserOutlined />
            <strong>Own records only</strong>
          </Space>
        </Checkbox>
        <div style={{ marginLeft: 24, marginTop: 4 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            For customers. They can sign in and see their own orders, bills and measurements —
            nothing belonging to anyone else, and nothing they can change.
          </Text>
        </div>
        {selfOnly && (
          <Alert
            type="info"
            showIcon
            style={{ marginTop: 12 }}
            message="This role is limited to the person's own records, so the permissions below don't apply. Untick it to grant boutique-wide access instead."
          />
        )}
      </Card>

      <div style={{ overflowX: 'auto', opacity: selfOnly ? 0.45 : 1 }}>
        <Table
          columns={columns}
          dataSource={FEATURES}
          rowKey="key"
          pagination={false}
          size="small"
          bordered
          style={{ background: '#fff', minWidth: 480 }}
        />
      </div>
    </Space>
  )
}
