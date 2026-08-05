import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button, Card, Col, Row, Select, Spin, Statistic, Table, Tag, Typography, Empty, Alert, Segmented,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowLeftOutlined } from '@ant-design/icons';
import {
  Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import dayjs from 'dayjs';
import {
  getBillReportSummary, getBillList,
} from '../api/reports';
import type { BillReportSummary, BillListItem } from '../api/reports';
import { colors, seriesColor, statusColor } from '../theme';

const { Title, Text } = Typography;

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const money = (v: number) =>
  `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const moneyExact = (v: number) =>
  `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Standard page frame: back link, then content, in the same padded centred column every
 * other screen uses. Wider than most pages because the charts sit side by side.
 *
 * Declared at module level, not inside the page: a component defined during render is a
 * new type on every pass, so React would throw the whole subtree away and rebuild it —
 * dropping focus in the filters and resetting the table each time state changed.
 */
function PageShell({ onBack, children }: { onBack: () => void; children: React.ReactNode }) {
  return (
    <div style={{ padding: '0 16px', maxWidth: 1200, margin: '0 auto' }}>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={onBack}
        style={{ marginBottom: 8, paddingLeft: 0 }}
      >
        Dashboard
      </Button>
      {children}
    </div>
  );
}

/** Shared tooltip so both charts read identically. */
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e8e8e8',
        borderRadius: 8,
        padding: '8px 10px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
        fontSize: 13,
      }}
    >
      {label != null && <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>}
      {payload.map((p: any) => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              width: 8, height: 8, borderRadius: 2, background: p.color ?? p.payload?.fill,
              display: 'inline-block',
            }}
          />
          <span style={{ color: colors.textSecondary }}>{p.name}:</span>
          <span style={{ fontWeight: 600 }}>{money(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState<BillReportSummary | null>(null);
  const [bills, setBills] = useState<BillListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);

  const [year, setYear] = useState<number | undefined>(undefined);
  const [month, setMonth] = useState<number | null>(null);
  // Billed and order value answer different questions and rarely agree, so they are
  // switched rather than drawn on one plot — two y-scales on one chart would mislead.
  const [measure, setMeasure] = useState<'billed' | 'orders'>('billed');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getBillReportSummary(year, month);
      setSummary(data);
      if (year === undefined) setYear(data.year);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  const loadBills = useCallback(async () => {
    setListLoading(true);
    try {
      const data = await getBillList(year, month, page - 1, 10);
      setBills(data.content);
      setTotal(data.totalElements);
    } catch {
      setBills([]);
      setTotal(0);
    } finally {
      setListLoading(false);
    }
  }, [year, month, page]);

  useEffect(() => { loadSummary(); }, [loadSummary]);
  useEffect(() => { loadBills(); }, [loadBills]);

  // Changing a filter always returns to the first page of the list.
  const onYear = (v: number) => { setYear(v); setPage(1); };
  const onMonth = (v: number | null) => { setMonth(v); setPage(1); };

  const goBack = () => navigate('/');

  if (loading && !summary) {
    return (
      <PageShell onBack={goBack}>
        <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
      </PageShell>
    );
  }

  // Kept inside the shell so a failed load still has a way back out.
  if (!summary) {
    return (
      <PageShell onBack={goBack}>
        <Empty description="Could not load reports" style={{ marginTop: 40 }} />
      </PageShell>
    );
  }

  const t = summary.totals;
  const monthSeries = summary.byMonth.map((p) => ({
    label: p.label,
    Billed: p.billedAmount,
    'Order value': p.orderValue,
    orders: p.orderCount,
  }));
  const typeTotal = summary.byOrderType.reduce((s, d) => s + d.amount, 0);

  const billColumns: ColumnsType<BillListItem> = [
    {
      title: 'Bill',
      dataIndex: 'billNumber',
      width: 80,
      render: (n: number) => <Text strong>#{n}</Text>,
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      width: 120,
      render: (d: string) => dayjs(d).format('DD MMM YYYY'),
    },
    { title: 'Customer', dataIndex: 'customerName', ellipsis: true },
    {
      title: 'Items',
      dataIndex: 'itemCount',
      width: 70,
      align: 'center',
    },
    {
      title: 'Amount',
      dataIndex: 'totalAmount',
      width: 130,
      align: 'right',
      render: (v: number) => (
        <Text strong style={{ color: colors.primary, fontVariantNumeric: 'tabular-nums' }}>
          {moneyExact(v)}
        </Text>
      ),
    },
  ];

  return (
    <PageShell onBack={goBack}>
      <div style={{ marginBottom: 12 }}>
        <Title level={4} style={{ margin: 0, color: colors.textPrimary }}>Reports &amp; Revenue</Title>
        <Text type="secondary">
          {month ? `${MONTHS[month - 1]} ${summary.year}` : summary.year}
        </Text>
      </div>

      {/* Filters — one row above everything they affect */}
      <Card size="small" style={{ marginBottom: 16 }} styles={{ body: { padding: 12 } }}>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={12} sm={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={summary.year}
              onChange={onYear}
              options={summary.availableYears.map((y) => ({ value: y, label: String(y) }))}
            />
          </Col>
          <Col xs={12} sm={8} md={5}>
            <Select
              style={{ width: '100%' }}
              value={month}
              onChange={onMonth}
              options={[
                { value: null, label: 'All months' },
                ...MONTHS.map((m, i) => ({ value: i + 1, label: m })),
              ]}
            />
          </Col>
        </Row>
      </Card>

      {/* Headline numbers — these are numbers, not charts */}
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Billed"
              value={t.billedAmount}
              precision={0}
              prefix="₹"
              valueStyle={{ color: colors.primary, fontSize: 22 }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t.billCount} {t.billCount === 1 ? 'bill' : 'bills'}
            </Text>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Order value"
              value={t.orderValue}
              precision={0}
              prefix="₹"
              valueStyle={{ fontSize: 22 }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t.orderCount} {t.orderCount === 1 ? 'order' : 'orders'}
            </Text>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Average bill"
              value={t.averageBill}
              precision={0}
              prefix="₹"
              valueStyle={{ fontSize: 22 }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>per bill</Text>
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="Estimated"
              value={t.orderEstimatedValue}
              precision={0}
              prefix="₹"
              valueStyle={{ fontSize: 22 }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>quoted on orders</Text>
          </Card>
        </Col>
      </Row>

      {/*
        Without this note a low "Order value" reads as a bad month rather than a data
        gap. Only shown when it is actually the explanation.
      */}
      {t.ordersWithoutAmount > 0 && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message={
            `${t.ordersWithoutAmount} of ${t.orderCount} orders in this period have no amount recorded, ` +
            'so "Order value" is lower than the real total. Set the cost on an order to include it.'
          }
        />
      )}

      <Row gutter={[16, 16]}>
        {/* Change over time — a bar chart, never a pie */}
        <Col xs={24} lg={14}>
          <Card
            title={month ? 'Selected month' : 'By month'}
            size="small"
            extra={
              <Segmented
                size="small"
                value={measure}
                onChange={(v) => setMeasure(v as 'billed' | 'orders')}
                options={[
                  { label: 'Billed', value: 'billed' },
                  { label: 'Order value', value: 'orders' },
                ]}
              />
            }
          >
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={monthSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={{ stroke: '#e8e8e8' }}
                    tick={{ fontSize: 12, fill: colors.textSecondary }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={54}
                    tick={{ fontSize: 12, fill: colors.textSecondary }}
                    tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                  <Bar
                    dataKey={measure === 'billed' ? 'Billed' : 'Order value'}
                    fill={measure === 'billed' ? seriesColor(0) : seriesColor(2)}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={38}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* Composition — what pie is actually good at */}
        <Col xs={24} lg={10}>
          <Card title="Billed by garment type" size="small">
            {summary.byOrderType.length === 0 ? (
              <Empty description="No bills in this period" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={summary.byOrderType}
                      dataKey="amount"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={2}
                      stroke="#fff"
                      strokeWidth={2}
                      label={false}
                    >
                      {summary.byOrderType.map((d, i) => (
                        <Cell key={d.name} fill={seriesColor(i)} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                    <Legend
                      verticalAlign="bottom"
                      height={54}
                      formatter={(value: string) => {
                        const row = summary.byOrderType.find((d) => d.name === value);
                        const pct = row && typeTotal > 0
                          ? ` ${Math.round((row.amount / typeTotal) * 100)}%`
                          : '';
                        return (
                          <span style={{ fontSize: 12, color: colors.textSecondary }}>
                            {value}
                            <span style={{ color: colors.textPrimary, fontWeight: 600 }}>{pct}</span>
                          </span>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        {/* Orders by status */}
        <Col xs={24} lg={10}>
          <Card title="Orders by status" size="small">
            {summary.byStatus.length === 0 ? (
              <Empty description="No orders in this period" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {summary.byStatus.map((s) => {
                  const max = Math.max(...summary.byStatus.map((x) => x.count), 1);
                  return (
                    <div key={s.name}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <Text>{s.name.replace(/_/g, ' ')}</Text>
                        <Text strong style={{ fontVariantNumeric: 'tabular-nums' }}>{s.count}</Text>
                      </div>
                      <div style={{ background: '#f0f0f0', borderRadius: 4, height: 8, marginTop: 4 }}>
                        <div
                          style={{
                            width: `${(s.count / max) * 100}%`,
                            background: statusColor(s.name),
                            height: '100%',
                            borderRadius: 4,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>

        {/* Top customers */}
        <Col xs={24} lg={14}>
          <Card title="Top customers by order value" size="small">
            {summary.topCustomers.length === 0 ? (
              <Empty description="No orders in this period" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {summary.topCustomers.map((c, i) => (
                  <div
                    key={c.userUid}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <Tag color={i === 0 ? 'gold' : undefined} style={{ margin: 0 }}>{i + 1}</Tag>
                      <Text ellipsis>{c.name}</Text>
                    </div>
                    <div style={{ whiteSpace: 'nowrap' }}>
                      <Text type="secondary" style={{ fontSize: 12, marginRight: 8 }}>
                        {c.orderCount} {c.orderCount === 1 ? 'order' : 'orders'}
                      </Text>
                      <Text strong style={{ fontVariantNumeric: 'tabular-nums' }}>{money(c.amount)}</Text>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* The bill list */}
      <Card title="All bills" size="small" style={{ marginTop: 16 }}>
        <Table
          rowKey="uid"
          size="small"
          loading={listLoading}
          columns={billColumns}
          dataSource={bills}
          scroll={{ x: 560 }}
          onRow={(record) => ({
            onClick: () => navigate(`/orders/${record.orderUid}`),
            style: { cursor: 'pointer' },
          })}
          pagination={{
            current: page,
            pageSize: 10,
            total,
            onChange: setPage,
            showSizeChanger: false,
            size: 'small',
          }}
          locale={{ emptyText: <Empty description="No bills in this period" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
        />
      </Card>
    </PageShell>
  );
}
