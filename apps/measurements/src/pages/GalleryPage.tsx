import { useEffect, useState, useCallback } from 'react';
import { Card, Spin, Empty, Typography, Button, Image, Grid, Tag } from 'antd';
import { ArrowLeftOutlined, PictureOutlined } from '@ant-design/icons';
import { Navigate, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { getGallery, type GalleryOrder } from '../api/gallery';
import { can } from '../permissions';

const { Title, Text } = Typography;
const { useBreakpoint } = Grid;

const PAGE_SIZE = 10;

export default function GalleryPage() {
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const [orders, setOrders] = useState<GalleryOrder[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const loadPage = useCallback((pageNo: number) => {
    setLoading(true);
    setError(null);
    getGallery(pageNo, PAGE_SIZE)
      .then((res) => {
        setOrders((prev) => (pageNo === 0 ? res.content : [...prev, ...res.content]));
        setHasMore(res.hasNext);
        setPage(res.pageNumber);
        setLoadedOnce(true);
      })
      .catch(() => setError('Could not load the image gallery'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadPage(0);
  }, [loadPage]);

  // Admin-only: self-only customers and staff without the permission never hold gallery:view.
  if (!can('gallery', 'view')) return <Navigate to="/" replace />;

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: screens.md ? 24 : 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
          Dashboard
        </Button>
      </div>
      <Title level={4} style={{ margin: '0 0 4px' }}>
        <PictureOutlined /> Image Gallery
      </Title>
      <Text type="secondary">
        Every order's photos in one place, grouped by customer and date — handy for matching a
        stray piece of fabric to its order.
      </Text>

      {error && orders.length === 0 ? (
        <Empty description={error} style={{ marginTop: 48 }}>
          <Button onClick={() => loadPage(0)}>Retry</Button>
        </Empty>
      ) : !loadedOnce ? (
        <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
      ) : orders.length === 0 ? (
        <Empty description="No order images yet." style={{ marginTop: 48 }} />
      ) : (
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Image.PreviewGroup>
            {orders.map((order) => (
              <Card
                key={order.orderUid}
                style={{ borderRadius: 16 }}
                styles={{ body: { padding: screens.md ? 16 : 12 } }}
              >
                <div
                  style={{
                    display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
                    gap: 8, marginBottom: 12, flexWrap: 'wrap', cursor: 'pointer',
                  }}
                  onClick={() => navigate(`/orders/${order.orderUid}`)}
                >
                  <div style={{ minWidth: 0 }}>
                    <Text strong style={{ fontSize: 15 }}>
                      {order.customerName}
                      {order.orderNumber != null && (
                        <Text type="secondary" style={{ fontWeight: 400 }}>  ·  #{order.orderNumber}</Text>
                      )}
                    </Text>
                    <div>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {dayjs(order.orderDate).format('ddd, DD MMM YYYY')}
                      </Text>
                    </div>
                  </div>
                  <Tag style={{ marginInlineEnd: 0, borderRadius: 12 }}>
                    {order.images.length} {order.images.length === 1 ? 'photo' : 'photos'}
                  </Tag>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {order.images.map((img) => (
                    <Image
                      key={img.uid}
                      src={img.imageUrl}
                      width={96}
                      height={96}
                      style={{ objectFit: 'cover', borderRadius: 8 }}
                    />
                  ))}
                </div>
              </Card>
            ))}
          </Image.PreviewGroup>

          {hasMore && (
            <div style={{ textAlign: 'center', padding: '8px 0 24px' }}>
              <Button onClick={() => loadPage(page + 1)} loading={loading}>
                Load more
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
