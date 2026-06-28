import { Row, Col } from 'antd';
import type { OrderType } from '../api/orders';
import { colors, orderTypeColor, orderTypeImage } from '../theme';

interface Props {
  orderTypes: OrderType[];
  selectedUid?: string;
  onSelect: (type: OrderType) => void;
}

export default function OrderTypeGrid({ orderTypes, selectedUid, onSelect }: Props) {
  return (
    <Row gutter={[12, 12]}>
      {orderTypes.map((type) => {
        const tc = orderTypeColor(type.name);
        const selected = type.uid === selectedUid;
        return (
          <Col key={type.uid} xs={8} sm={6} md={6} lg={4}>
            <div
              role="button"
              onClick={() => onSelect(type)}
              style={{
                cursor: 'pointer',
                background: tc.bg,
                border: `${selected ? 3 : 1}px solid ${selected ? colors.primary : tc.tint}`,
                borderRadius: 16,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                aspectRatio: '1 / 1',
                transition: 'border-color 0.15s, box-shadow 0.15s',
                boxShadow: selected ? '0 4px 12px rgba(0,0,0,0.12)' : '0 1px 4px rgba(0,0,0,0.06)',
              }}
            >
              <img
                src={orderTypeImage(type.name)}
                alt={type.name}
                style={{ width: 56, height: 56, objectFit: 'contain' }}
              />
              <div style={{ fontSize: 13, fontWeight: 600, color: tc.tint, textAlign: 'center', lineHeight: 1.2 }}>
                {type.name}
              </div>
            </div>
          </Col>
        );
      })}
    </Row>
  );
}
