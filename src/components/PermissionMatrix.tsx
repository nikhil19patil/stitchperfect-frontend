import { Table, Checkbox } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { FEATURES, ALL_ACTIONS } from '../types'
import type { Permission, Action } from '../types'

interface Props {
  permissions: Permission[]
  onChange: (permissions: Permission[]) => void
  readonly?: boolean
}

export const PermissionMatrix: React.FC<Props> = ({ permissions, onChange, readonly = false }) => {
  const hasPermission = (feature: string, action: string) =>
    permissions.some((p) => p.feature === feature && p.action === action)

  const toggle = (feature: string, action: Action) => {
    if (readonly) return
    const exists = hasPermission(feature, action)
    if (exists) {
      onChange(permissions.filter((p) => !(p.feature === feature && p.action === action)))
    } else {
      onChange([...permissions, { feature: feature as any, action }])
    }
  }

  const toggleRow = (feature: string, actions: Action[]) => {
    if (readonly) return
    const allChecked = actions.every((a) => hasPermission(feature, a))
    const filtered = permissions.filter((p) => p.feature !== feature)
    if (allChecked) {
      onChange(filtered)
    } else {
      onChange([...filtered, ...actions.map((a) => ({ feature: feature as any, action: a }))])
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
      onChange([...permissions, ...toAdd])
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
    <div style={{ overflowX: 'auto' }}>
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
  )
}
