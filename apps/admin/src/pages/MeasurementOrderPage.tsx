import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Card, Typography, Space, List, Empty, message, Spin, Button, Tooltip, Row, Col, Tag,
} from 'antd'
import { HolderOutlined, AppstoreOutlined, UndoOutlined } from '@ant-design/icons'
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
import { getAllOrderTypes, type OrderType } from '../api/orderTypes'
import {
  getBoutiqueMeasurementOrders,
  saveMeasurementOrder,
} from '../api/measurementSettings'
import { MEASUREMENT_MAPPINGS, mergeOrder } from '../measurementMappings'

const { Title, Text } = Typography

// ── One draggable measurement row ─────────────────────────────────────────────

const SortableFieldRow: React.FC<{ fieldKey: string; label: string; index: number }> = ({
  fieldKey,
  label,
  index,
}) => {
  const {
    attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging,
  } = useSortable({ id: fieldKey })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
        background: isDragging ? '#f0f0ff' : '#fff',
        border: '1px solid #f0f0f0',
        borderRadius: 8,
        padding: '10px 12px',
        marginBottom: 8,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
      {...attributes}
    >
      <HolderOutlined
        ref={setActivatorNodeRef as React.Ref<HTMLSpanElement>}
        {...listeners}
        style={{ cursor: 'grab', color: '#bbb', fontSize: 16, touchAction: 'none' }}
      />
      <Text type="secondary" style={{ width: 24, textAlign: 'right' }}>{index + 1}</Text>
      <Text strong>{label}</Text>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export const MeasurementOrderPage: React.FC = () => {
  const [orderTypes, setOrderTypes] = useState<OrderType[]>([])
  // orderTypeUid -> saved sequence of field keys ([] = app default)
  const [savedOrders, setSavedOrders] = useState<Record<string, string[]>>({})
  const [selectedUid, setSelectedUid] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const savePending = useRef(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const load = async () => {
    setLoading(true)
    try {
      const [types, orders] = await Promise.all([
        getAllOrderTypes(),
        getBoutiqueMeasurementOrders(),
      ])
      // Only show order types we have measurement fields for — others can't be reordered.
      const supported = types.filter((t) => (MEASUREMENT_MAPPINGS[t.name]?.length ?? 0) > 0)
      setOrderTypes(supported)
      setSavedOrders(Object.fromEntries(orders.map((o) => [o.orderTypeUid, o.order])))
      setSelectedUid((prev) => prev ?? supported[0]?.uid ?? null)
    } catch {
      message.error('Failed to load measurement settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const selectedType = orderTypes.find((t) => t.uid === selectedUid) ?? null

  // The fields to show for the selected type, in the boutique's saved order (default otherwise).
  const fields = useMemo<[string, string][]>(() => {
    if (!selectedType) return []
    return mergeOrder(selectedType.name, savedOrders[selectedType.uid] ?? [])
  }, [selectedType, savedOrders])

  const isCustomized = !!selectedType && (savedOrders[selectedType.uid]?.length ?? 0) > 0

  const persist = async (uid: string, keys: string[]) => {
    if (savePending.current) return
    savePending.current = true
    setSaving(true)
    try {
      await saveMeasurementOrder(uid, keys)
      message.success('Order saved', 1)
    } catch {
      message.error('Failed to save — refreshing')
      load()
    } finally {
      savePending.current = false
      setSaving(false)
    }
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id || !selectedType) return
    const keys = fields.map(([k]) => k)
    const oldIndex = keys.indexOf(String(active.id))
    const newIndex = keys.indexOf(String(over.id))
    if (oldIndex < 0 || newIndex < 0) return
    const reordered = arrayMove(keys, oldIndex, newIndex)
    setSavedOrders((prev) => ({ ...prev, [selectedType.uid]: reordered }))
    persist(selectedType.uid, reordered)
  }

  const handleReset = () => {
    if (!selectedType) return
    setSavedOrders((prev) => ({ ...prev, [selectedType.uid]: [] }))
    persist(selectedType.uid, [])
  }

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Measurement Order</Title>
        <Text type="secondary">
          Pick an order type, then drag <HolderOutlined style={{ color: '#bbb' }} /> the
          measurements into the sequence you want. This order is used everywhere measurements
          are shown — order forms, order details and receipts.
        </Text>
      </div>

      <Spin spinning={loading}>
        {orderTypes.length === 0 && !loading ? (
          <Card>
            <Empty description="No order types with measurements found for this boutique" />
          </Card>
        ) : (
          <Row gutter={16}>
            {/* Order type selector */}
            <Col xs={24} md={8} lg={7} style={{ marginBottom: 16 }}>
              <Card size="small" title="Order Types" styles={{ body: { padding: 8 } }}>
                <List
                  dataSource={orderTypes}
                  renderItem={(t) => {
                    const selected = t.uid === selectedUid
                    const custom = (savedOrders[t.uid]?.length ?? 0) > 0
                    return (
                      <List.Item
                        onClick={() => setSelectedUid(t.uid)}
                        style={{
                          cursor: 'pointer',
                          padding: '10px 12px',
                          borderRadius: 8,
                          background: selected ? '#f3effe' : undefined,
                          border: selected ? '1px solid #d3bffc' : '1px solid transparent',
                        }}
                      >
                        <Space>
                          <AppstoreOutlined style={{ color: selected ? '#7c3aed' : '#bbb' }} />
                          <Text strong={selected}>{t.name}</Text>
                        </Space>
                        {custom && <Tag color="purple">Custom</Tag>}
                      </List.Item>
                    )
                  }}
                />
              </Card>
            </Col>

            {/* Draggable measurement list */}
            <Col xs={24} md={16} lg={17}>
              <Card
                size="small"
                title={selectedType ? `${selectedType.name} — ${fields.length} measurements` : 'Measurements'}
                extra={
                  <Tooltip title="Restore the app's default order for this type">
                    <Button
                      size="small"
                      icon={<UndoOutlined />}
                      onClick={handleReset}
                      disabled={!isCustomized || saving}
                    >
                      Reset to default
                    </Button>
                  </Tooltip>
                }
              >
                {selectedType ? (
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={fields.map(([k]) => k)} strategy={verticalListSortingStrategy}>
                      {fields.map(([key, label], index) => (
                        <SortableFieldRow key={key} fieldKey={key} label={label} index={index} />
                      ))}
                    </SortableContext>
                  </DndContext>
                ) : (
                  <Empty description="Select an order type" />
                )}
              </Card>
            </Col>
          </Row>
        )}
      </Spin>
    </>
  )
}
