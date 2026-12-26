import { useEffect, useMemo, useState } from 'react';
import {
  Card, Spin, Empty, Tag, Typography, Badge, Calendar, Button, Grid,
} from 'antd';
import { ArrowLeftOutlined, CalendarOutlined } from '@ant-design/icons';
import { Navigate, useNavigate } from 'react-router-dom';
import dayjs, { type Dayjs } from 'dayjs';
import { getDeliverySchedule, type ScheduleOrder } from '../api/orders';
import { statusColor } from '../theme';
import { can } from '../permissions';

const { Title, Text } = Typography;
const { useBreakpoint } = Grid;

const prettyStatus = (s: string) =>
  s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function OrderRow({ order, onOpen }: { order: ScheduleOrder; onOpen: () => void }) {
  return (
    <div
      onClick={onOpen}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 12, padding: '10px 4px', cursor: 'pointer', borderBottom: '1px solid #f0f0f0',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <Text strong style={{ display: 'block' }} ellipsis>
          {order.customerName}
          {order.orderNumber != null && (
            <Text type="secondary" style={{ fontWeight: 400 }}>  ·  #{order.orderNumber}</Text>
          )}
        </Text>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {order.dueDate ? `Due ${dayjs(order.dueDate).format('ddd, DD MMM YYYY')}` : 'No due date'}
        </Text>
      </div>
      <Tag color={statusColor(order.status)} style={{ marginInlineEnd: 0, borderRadius: 12, fontWeight: 500 }}>
        {prettyStatus(order.status)}
      </Tag>
    </div>
  );
}

function Bucket({
  title, color, orders, onOpen, emptyHint,
}: {
  title: string; color: string; orders: ScheduleOrder[];
  onOpen: (uid: string) => void; emptyHint?: string;
}) {
  if (orders.length === 0 && !emptyHint) return null;
  return (
    <Card
      style={{ borderRadius: 16, marginBottom: 16 }}
      styles={{ body: { padding: 16 } }}
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Badge color={color} />
          <span>{title}</span>
          <Tag style={{ marginInlineStart: 4 }}>{orders.length}</Tag>
        </span>
      }
    >
      {orders.length === 0 ? (
        <Text type="secondary">{emptyHint}</Text>
      ) : (
        orders.map((o) => <OrderRow key={o.uid} order={o} onOpen={() => onOpen(o.uid)} />)
      )}
    </Card>
  );
}

export default function SchedulePage() {
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const [orders, setOrders] = useState<ScheduleOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);
  // The date the calendar is showing. Kept apart from selectedDate so the year/month
  // pickers can move the calendar without picking a day (or being snapped back to it).
  const [panelDate, setPanelDate] = useState<Dayjs>(() => dayjs());

  useEffect(() => {
    getDeliverySchedule()
      .then(setOrders)
      .catch(() => setError('Could not load the delivery schedule'));
  }, []);

  const today = dayjs().startOf('day');

  // Orders due per calendar day, for the workload badges.
  const countByDate = useMemo(() => {
    const m: Record<string, number> = {};
    (orders ?? []).forEach((o) => {
      if (o.dueDate) m[o.dueDate] = (m[o.dueDate] ?? 0) + 1;
    });
    return m;
  }, [orders]);

  const buckets = useMemo(() => {
    const overdue: ScheduleOrder[] = [];
    const thisWeek: ScheduleOrder[] = [];
    const nextWeek: ScheduleOrder[] = [];
    const later: ScheduleOrder[] = [];
    const noDate: ScheduleOrder[] = [];
    const weekEnd = today.add(7, 'day');
    const twoWeeks = today.add(14, 'day');
    (orders ?? []).forEach((o) => {
      if (!o.dueDate) { noDate.push(o); return; }
      const d = dayjs(o.dueDate).startOf('day');
      if (d.isBefore(today)) overdue.push(o);
      else if (!d.isAfter(weekEnd)) thisWeek.push(o);
      else if (!d.isAfter(twoWeeks)) nextWeek.push(o);
      else later.push(o);
    });
    return { overdue, thisWeek, nextWeek, later, noDate };
  }, [orders, today]);

  const openOrder = (uid: string) => navigate(`/orders/${uid}`);

  const ordersOnSelectedDay = useMemo(() => {
    if (!selectedDate) return [];
    const key = selectedDate.format('YYYY-MM-DD');
    return (orders ?? []).filter((o) => o.dueDate === key);
  }, [orders, selectedDate]);

  // Dedicated schedule permission (self-only customers never hold it).
  if (!can('schedule', 'view')) return <Navigate to="/" replace />;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: screens.md ? 24 : 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
          Dashboard
        </Button>
      </div>
      <Title level={4} style={{ margin: '0 0 4px' }}>
        <CalendarOutlined /> Delivery Schedule
      </Title>
      <Text type="secondary">Open orders by due date — plan the next couple of weeks.</Text>

      {error ? (
        <Empty description={error} style={{ marginTop: 48 }}>
          <Button onClick={() => { setError(null); setOrders(null); getDeliverySchedule().then(setOrders).catch(() => setError('Could not load the delivery schedule')); }}>
            Retry
          </Button>
        </Empty>
      ) : orders === null ? (
        <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
      ) : (
        <>
          {/* Workload calendar: each day shows how many orders are due, so an admin can
              see busy days at a glance. Tap a day to see just that day's orders. */}
          <Card style={{ borderRadius: 16, margin: '16px 0' }} styles={{ body: { padding: screens.md ? 12 : 4 } }}>
            <Calendar
              fullscreen={false}
              value={panelDate}
              onPanelChange={(d) => setPanelDate(d)}
              onSelect={(d, info) => {
                // Year/month pickers (and clicking a day in the next/previous month)
                // move the calendar to that month.
                setPanelDate(d);
                if (info.source === 'date') {
                  const key = d.format('YYYY-MM-DD');
                  setSelectedDate((prev) => (prev && prev.format('YYYY-MM-DD') === key ? null : d));
                }
              }}
              cellRender={(date) => {
                const n = countByDate[date.format('YYYY-MM-DD')];
                if (!n) return null;
                const overdue = date.startOf('day').isBefore(today);
                return (
                  <div style={{ textAlign: 'center' }}>
                    <Badge
                      count={n}
                      color={overdue ? '#ef4444' : '#7c3aed'}
                      overflowCount={99}
                      style={{ fontSize: 10 }}
                    />
                  </div>
                );
              }}
            />
          </Card>

          {selectedDate && (
            <Card
              style={{ borderRadius: 16, marginBottom: 16 }}
              styles={{ body: { padding: 16 } }}
              title={`Due on ${selectedDate.format('ddd, DD MMM YYYY')}`}
              extra={<Button size="small" type="text" onClick={() => setSelectedDate(null)}>Clear</Button>}
            >
              {ordersOnSelectedDay.length === 0 ? (
                <Text type="secondary">No orders due on this day.</Text>
              ) : (
                ordersOnSelectedDay.map((o) => <OrderRow key={o.uid} order={o} onOpen={() => openOrder(o.uid)} />)
              )}
            </Card>
          )}

          {orders.length === 0 ? (
            <Empty description="No open orders — nothing to deliver right now." style={{ marginTop: 32 }} />
          ) : (
            <>
              <Bucket title="Overdue" color="#ef4444" orders={buckets.overdue} onOpen={openOrder} />
              <Bucket title="Due this week" color="#f59e0b" orders={buckets.thisWeek} onOpen={openOrder} />
              <Bucket title="Next week" color="#eab308" orders={buckets.nextWeek} onOpen={openOrder} />
              <Bucket title="Later" color="#10b981" orders={buckets.later} onOpen={openOrder} />
              <Bucket
                title="No due date"
                color="#9ca3af"
                orders={buckets.noDate}
                onOpen={openOrder}
                emptyHint={undefined}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
