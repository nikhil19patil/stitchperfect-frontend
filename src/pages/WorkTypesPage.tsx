import { createContext, useContext, useEffect, useRef, useState } from 'react'
import {
  Card, Table, Button, Space, Tag, Typography, Modal, Form,
  Input, InputNumber, Switch, message, Tooltip,
} from 'antd'
import {
  PlusOutlined, EditOutlined, PoweroffOutlined, ToolOutlined, HolderOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { getAllWorkTypes, createWorkType, updateWorkType, reorderWorkTypes } from '../api/workTypes'
import type { WorkType } from '../types'

const { Title, Text } = Typography

// ── Drag handle context ───────────────────────────────────────────────────────

interface DragContextValue {
  listeners?: ReturnType<typeof useSortable>['listeners']
  setActivatorNodeRef?: ReturnType<typeof useSortable>['setActivatorNodeRef']
}

const RowDragHandleCtx = createContext<DragContextValue>({})

// ── Sortable row wrapper ──────────────────────────────────────────────────────

const SortableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement> & { 'data-row-key': string }> = ({
  children,
  ...props
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props['data-row-key'] })

  return (
    <RowDragHandleCtx.Provider value={{ listeners, setActivatorNodeRef }}>
      <tr
        {...props}
        ref={setNodeRef}
        style={{
          ...props.style,
          transform: CSS.Transform.toString(transform),
          transition,
          opacity: isDragging ? 0.5 : undefined,
          background: isDragging ? '#f0f0ff' : undefined,
        }}
        {...attributes}
      >
        {children}
      </tr>
    </RowDragHandleCtx.Provider>
  )
}

// ── Drag handle cell icon ─────────────────────────────────────────────────────

const DragHandle: React.FC = () => {
  const { listeners, setActivatorNodeRef } = useContext(RowDragHandleCtx)
  return (
    <HolderOutlined
      ref={setActivatorNodeRef as React.Ref<HTMLSpanElement>}
      {...listeners}
      style={{ cursor: 'grab', color: '#bbb', fontSize: 16, touchAction: 'none' }}
    />
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

export const WorkTypesPage: React.FC = () => {
  const [workTypes, setWorkTypes] = useState<WorkType[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingType, setEditingType] = useState<WorkType | null>(null)
  const [saving, setSaving] = useState(false)
  const [togglingUid, setTogglingUid] = useState<string | null>(null)
  const reorderPending = useRef(false)
  const [form] = Form.useForm()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const fetchWorkTypes = async () => {
    setLoading(true)
    try {
      const data = await getAllWorkTypes()
      setWorkTypes(data)
    } catch {
      message.error('Failed to load work types')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchWorkTypes() }, [])

  // ── Drag end ──────────────────────────────────────────────────────────────

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return

    const oldIndex = workTypes.findIndex((wt) => wt.uid === String(active.id))
    const newIndex = workTypes.findIndex((wt) => wt.uid === String(over.id))
    const reordered = arrayMove(workTypes, oldIndex, newIndex)

    setWorkTypes(reordered)

    if (reorderPending.current) return
    reorderPending.current = true
    try {
      await reorderWorkTypes(reordered.map((wt) => wt.uid))
    } catch {
      message.error('Failed to save order — refreshing')
      fetchWorkTypes()
    } finally {
      reorderPending.current = false
    }
  }

  // ── Modal helpers ─────────────────────────────────────────────────────────

  const openCreate = () => {
    setEditingType(null)
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (type: WorkType) => {
    setEditingType(type)
    form.setFieldsValue({ name: type.name, defaultAmount: type.defaultAmount, isActive: type.isActive })
    setModalOpen(true)
  }

  const handleSave = async (values: { name: string; defaultAmount?: number; isActive?: boolean }) => {
    setSaving(true)
    try {
      if (editingType) {
        await updateWorkType(editingType.uid, {
          name: values.name,
          defaultAmount: values.defaultAmount ?? null,
          isActive: values.isActive ?? true,
        })
        message.success('Work type updated')
      } else {
        await createWorkType({ name: values.name, defaultAmount: values.defaultAmount ?? null })
        message.success(`"${values.name}" created`)
      }
      setModalOpen(false)
      fetchWorkTypes()
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to save work type')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (type: WorkType) => {
    setTogglingUid(type.uid)
    try {
      await updateWorkType(type.uid, {
        name: type.name,
        defaultAmount: type.defaultAmount,
        isActive: !type.isActive,
      })
      message.success(`"${type.name}" ${type.isActive ? 'deactivated' : 'activated'}`)
      fetchWorkTypes()
    } catch (err: any) {
      message.error(err.response?.data?.message ?? 'Failed to update status')
    } finally {
      setTogglingUid(null)
    }
  }

  // ── Columns ───────────────────────────────────────────────────────────────

  const columns: ColumnsType<WorkType> = [
    {
      key: 'drag',
      width: 40,
      render: () => <DragHandle />,
    },
    {
      title: 'Work Type',
      dataIndex: 'name',
      render: (name, record) => (
        <Space>
          <ToolOutlined style={{ color: record.isActive ? '#7c3aed' : '#bbb' }} />
          <Text strong={record.isActive} type={record.isActive ? undefined : 'secondary'}>
            {name}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Default Price (₹ / piece)',
      dataIndex: 'defaultAmount',
      align: 'right',
      render: (amt) =>
        amt != null
          ? <Text strong style={{ color: '#16a34a' }}>₹{Number(amt).toLocaleString('en-IN')}</Text>
          : <Text type="secondary">—</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'isActive',
      width: 110,
      filters: [
        { text: 'Active', value: true },
        { text: 'Inactive', value: false },
      ],
      onFilter: (value, record) => record.isActive === value,
      render: (active: boolean) =>
        active ? <Tag color="green">Active</Tag> : <Tag color="default">Inactive</Tag>,
    },
    {
      title: 'Actions',
      width: 110,
      render: (_, record) => (
        <Space>
          <Tooltip title="Edit">
            <Button icon={<EditOutlined />} size="small" onClick={() => openEdit(record)} />
          </Tooltip>
          <Tooltip title={record.isActive ? 'Deactivate' : 'Activate'}>
            <Button
              icon={<PoweroffOutlined />}
              size="small"
              danger={record.isActive}
              type={record.isActive ? 'default' : 'primary'}
              loading={togglingUid === record.uid}
              onClick={() => handleToggle(record)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ]

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Work Types</Title>
          <Text type="secondary">
            Drag <HolderOutlined style={{ color: '#bbb' }} /> rows to reorder — most used first
          </Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Add Work Type
        </Button>
      </div>

      <Card>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext
            items={workTypes.map((wt) => wt.uid)}
            strategy={verticalListSortingStrategy}
          >
            <Table
              columns={columns}
              dataSource={workTypes}
              rowKey="uid"
              loading={loading}
              pagination={false}
              scroll={{ x: 500 }}
              components={{ body: { row: SortableRow } }}
            />
          </SortableContext>
        </DndContext>
      </Card>

      <Modal
        title={editingType ? `Edit — ${editingType.name}` : 'New Work Type'}
        open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields() }}
        footer={null}
        width={420}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          initialValues={{ isActive: true }}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            name="name"
            label="Name"
            rules={[
              { required: true, message: 'Enter a work type name' },
              { max: 100, message: 'Max 100 characters' },
            ]}
          >
            <Input placeholder="e.g. Cutting, Stitching, Embroidery" size="large" />
          </Form.Item>

          <Form.Item
            name="defaultAmount"
            label="Default Amount (₹ per piece)"
            extra="Leave blank if price varies per job"
          >
            <InputNumber
              placeholder="e.g. 50"
              min={0}
              precision={2}
              style={{ width: '100%' }}
              size="large"
              prefix="₹"
            />
          </Form.Item>

          {editingType && (
            <Form.Item name="isActive" label="Status" valuePropName="checked">
              <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
            </Form.Item>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <Button onClick={() => { setModalOpen(false); form.resetFields() }}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={saving}>
              {editingType ? 'Save Changes' : 'Create'}
            </Button>
          </div>
        </Form>
      </Modal>
    </>
  )
}
