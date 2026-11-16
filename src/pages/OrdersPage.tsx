import { useState, useEffect, useCallback, useRef } from 'react';
import { Input, Card, Tag, Typography, Spin, Empty, Avatar, Button, Select } from 'antd';
import { SearchOutlined, UserOutlined, PlusOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { searchOrders, getOrderStatuses } from '../api/orders';
import type { OrderSummary, OrderStatus } from '../api/orders';
import { useDebounce } from '../hooks/useDebounce';
import { colors, statusColor } from '../theme';
import { can, isSelfOnly } from '../permissions';
import { maskMobile } from '../utils/phone';

const { Text, Title } = Typography;

const PAGE_SIZE = 50;

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// "in_progress" → "In Progress"
const humanStatus = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function OrdersPage() {
  const selfOnly = isSelfOnly();
  const [query, setQuery] = useState('');
  const [statusUid, setStatusUid] = useState<string | undefined>(undefined);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const debouncedQuery = useDebounce(query, 400);
  const navigate = useNavigate();
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Status options for the filter, loaded once.
  useEffect(() => {
    getOrderStatuses().then(setStatuses).catch(() => setStatuses([]));
  }, []);

  // Initial load / new search — re-runs when the query or the status filter changes.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    searchOrders(debouncedQuery, 0, PAGE_SIZE, statusUid)
      .then((data) => {
        if (cancelled) return;
        setOrders(data.content);
        setPage(0);
        setHasMore(!data.last);
      })
      .catch(() => {
        if (cancelled) return;
        setOrders([]);
        setHasMore(false);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [debouncedQuery, statusUid]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const data = await searchOrders(debouncedQuery, next, PAGE_SIZE, statusUid);
      setOrders((prev) => {
        const seen = new Set(prev.map((o) => o.uid));
        const fresh = data.content.filter((o) => !seen.has(o.uid));
        return [...prev, ...fresh];
      });
      setPage(next);
      setHasMore(!data.last);
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, page, debouncedQuery, statusUid]);

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, hasMore]);

  return (
    <div style={{ padding: '0 16px', maxWidth: 600, margin: '0 auto' }}>
      {/* Customers have no dashboard to go back to, and searching a list of their own
          orders by customer name would find only themselves. */}
      {selfOnly ? (
        <>
          <Title level={4} style={{ margin: '4px 0 12px' }}>My Orders</Title>
          <div style={{ marginBottom: 16 }}>
            <Select
              allowClear
              size="large"
              placeholder="All statuses"
              value={statusUid}
              onChange={(v) => setStatusUid(v)}
              style={{ width: '100%', maxWidth: 240 }}
              options={statuses.map((s) => ({ value: s.uid, label: humanStatus(s.status) }))}
            />
          </div>
        </>
      ) : (
        <>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')} style={{ marginBottom: 8, paddingLeft: 0 }}>
            Dashboard
          </Button>
          <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
            <Input
              size="large"
              placeholder="Search by customer name…"
              prefix={<SearchOutlined style={{ color: colors.textSecondary }} />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              allowClear
              style={{ borderRadius: 12 }}
            />
            {can('orders', 'add') && (
              <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => navigate('/orders/new')}>
                Create
              </Button>
            )}
          </div>
          <div style={{ marginBottom: 16 }}>
            <Select
              allowClear
              size="large"
              placeholder="All statuses"
              value={statusUid}
              onChange={(v) => setStatusUid(v)}
              style={{ width: '100%', maxWidth: 240 }}
              options={statuses.map((s) => ({ value: s.uid, label: humanStatus(s.status) }))}
            />
          </div>
        </>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin size="large" />
        </div>
      ) : orders.length === 0 ? (
        <Empty description="No orders found" style={{ marginTop: 40 }} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {orders.map((order) => {
            const sc = statusColor(order.statusName);
            return (
              <Card
                key={order.uid}
                hoverable
                style={{ width: '100%', cursor: 'pointer', borderRadius: 12 }}
                styles={{ body: { padding: 16 } }}
                onClick={() => navigate(`/orders/${order.uid}`)}
              >
                {/* Header: customer + status */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <Avatar icon={<UserOutlined />} style={{ background: colors.primary, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 15,
                        color: colors.textPrimary,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {order.customerName}
                    </div>
                    <Text type="secondary" style={{ fontSize: 13 }}>
                      {maskMobile(order.customerMobile)}
                    </Text>
                  </div>
                  {order.billCount > 0 && (
                    <Tag
                      color="green"
                      style={{ flexShrink: 0, borderRadius: 12, fontWeight: 500 }}
                      title={`${order.billCount} bill${order.billCount > 1 ? 's' : ''} generated`}
                    >
                      🧾 {order.billCount}
                    </Tag>
                  )}
                  <Tag color={sc} style={{ flexShrink: 0, borderRadius: 12, fontWeight: 500, textTransform: 'capitalize' }}>
                    {order.statusName?.replace(/_/g, ' ')}
                  </Tag>
                </div>

                {/* Dates row */}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 12, color: colors.textSecondary }}>Ordered on</div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: colors.textPrimary }}>
                      {formatDate(order.orderDate)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: colors.textSecondary }}>Due Date</div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: colors.textPrimary }}>
                      {formatDate(order.dueDate)}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}

          {/* Infinite-scroll sentinel + loader */}
          <div ref={sentinelRef} style={{ height: 1 }} />
          {loadingMore && (
            <div style={{ textAlign: 'center', padding: 16 }}>
              <Spin />
            </div>
          )}
          {!hasMore && orders.length > 0 && (
            <div style={{ textAlign: 'center', padding: 12 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {orders.length} order{orders.length === 1 ? '' : 's'}
              </Text>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
