// Color palette mirrored from the Android app (ui/theme/Color.kt)
export const colors = {
  primary: '#009688',
  primaryDark: '#00796B',
  primaryLight: '#B2DFDB',
  accent: '#FFC107',

  textPrimary: '#212121',
  textSecondary: '#757575',
  textIcons: '#FFFFFF',
  divider: '#BDBDBD',

  backgroundLight: '#F8F9FA',
  backgroundMedium: '#E0E0E0',
  backgroundSelected: '#E3F2FD',

  whatsapp: '#075E54',
};

// Order status colors (AntD Tag color names or hex)
export const STATUS_COLORS: Record<string, string> = {
  not_started: '#6B7280',
  in_progress: '#2196F3',
  on_hold: '#FF9800',
  delivered: '#4CAF50',
  completed: '#009688',
  cancelled: '#F44336',
};

// Order type tints mirrored from Color.kt (background, text)
export const ORDER_TYPE_COLORS: Record<string, { bg: string; tint: string }> = {
  Blouse: { bg: '#F3E5F5', tint: '#7B1FA2' },
  Kurti: { bg: '#E8F5E8', tint: '#4CAF50' },
  Pant: { bg: '#E3F2FD', tint: '#2196F3' },
  Suit: { bg: '#FFF8E1', tint: '#FFC107' },
  'Kurta Pant': { bg: '#FFF8E1', tint: '#FFA000' },
  Saree: { bg: '#FFEBEE', tint: '#E91E63' },
  'Full Dress': { bg: '#FFEBEE', tint: '#E91E63' },
  Frock: { bg: '#E0F2F1', tint: '#009688' },
  'Skirt Top': { bg: '#F3E5F5', tint: '#9C27B0' },
  Skirt: { bg: '#F3E5F5', tint: '#9C27B0' },
};

export function orderTypeColor(name?: string) {
  return (name && ORDER_TYPE_COLORS[name]) || { bg: '#F5F5F5', tint: '#9E9E9E' };
}

// Order-type artwork copied from the Android app into /public/order-types/.
// Maps order type name -> image file (served from the public root).
const ORDER_TYPE_IMAGE: Record<string, string> = {
  blouse: '/order-types/blouse.webp',
  kurti: '/order-types/kurti.webp',
  pant: '/order-types/pant.webp',
  'kurta pant': '/order-types/kurta_pant.webp',
  'full dress': '/order-types/full_dress.webp',
  frock: '/order-types/frock.webp',
  'skirt top': '/order-types/skirt_top.webp',
};

export function orderTypeImage(name?: string): string {
  return (name && ORDER_TYPE_IMAGE[name.toLowerCase()]) || '/order-types/blouse.webp';
}

export function statusColor(name?: string) {
  return (name && STATUS_COLORS[name]) || '#6B7280';
}
