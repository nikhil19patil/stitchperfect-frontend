import apiClient from './client';

export interface OrderType {
  uid: string;
  name: string;
}

export interface SleeveMeasurement {
  sleeveLength: number;
  sleeveRound: number;
}

// ---- App-facing (mapped) types ----

export interface OrderSummary {
  uid: string;
  customerName: string;
  customerMobile: string;
  statusName: string;
  orderDate: string | null;
  dueDate: string | null;
  billCount: number;
}

export interface PagedOrders {
  content: OrderSummary[];
  totalElements: number;
  totalPages: number;
  pageNumber: number;
  last: boolean;
}

export interface OrderImage {
  uid: string;
  imageType: string;
  imageUrl: string;
}

export interface OrderItem {
  uid: string;
  orderType: OrderType;
  comment: string | null;
  nickname: string | null;
  measurement: Record<string, number | boolean | string | null> | null;
  sleeves: SleeveMeasurement[];
  images: OrderImage[];
}

export interface OrderDetails {
  uid: string;
  userUid: string;
  customerName: string;
  customerMobile: string;
  statusName: string;
  /** Per-boutique running number (V28) — printed on the customer receipt. */
  orderNumber: number | null;
  /** When the order was placed. Read-only — shown for context, never edited. */
  orderDate: string | null;
  dueDate: string | null;
  estimatedCost: number;
  orderItems: OrderItem[];
}

export interface OrderStatus {
  uid: string;
  status: string;
}

// ---- Raw backend response shapes ----

interface RawUser { uid: string; name: string; mobile: string }
interface RawStatus { status: string }
interface RawOrderListItem {
  uid: string;
  user: RawUser;
  status: RawStatus;
  orderDate: string | null;
  dueDate: string | null;
  billCount?: number;
}
interface RawPaged<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  pageNumber: number;
  last: boolean;
}

interface RawMeasurement {
  nickname?: string | null;
  sleeves?: SleeveMeasurement[] | null;
  [key: string]: unknown;
}
interface RawImage {
  uid: string;
  imageType: string;
  imageUrl: string;
}
interface RawOrderItem {
  uid: string;
  orderType: OrderType;
  comment: string | null;
  measurement: RawMeasurement | null;
  images: RawImage[] | null;
}
interface RawOrderComplete {
  order: {
    uid: string;
    orderNumber: number | null;
    user: RawUser;
    status: string;
    orderDate: string | null;
    dueDate: string | null;
    estimatedCost: number;
    orderItems: RawOrderItem[];
  };
}

// ---- Request payloads ----

export interface MeasurementPayload {
  orderUid: string;
  orderTypeUid: string;
  comment: string;
  nickname: string;
  hasSleeve?: boolean;
  sleeves?: SleeveMeasurement[];
  [key: string]: unknown;
}

// ---- API calls ----

export const getOrderTypes = () =>
  apiClient.get<OrderType[]>('/order-types').then((r) => r.data);

// ── Delivery schedule (planning view) ──
export interface ScheduleOrder {
  uid: string;
  orderNumber: number | null;
  customerName: string;
  dueDate: string | null; // ISO date (yyyy-MM-dd) or null when no due date is set
  status: string;
}

/** Open orders (not delivered/cancelled) for the current boutique, sorted by due date. */
export const getDeliverySchedule = () =>
  apiClient.get<ScheduleOrder[]>('/orders/schedule').then((r) => r.data);

export const searchOrders = (
  customerName: string,
  page = 0,
  size = 50,
  statusUid?: string,
): Promise<PagedOrders> =>
  apiClient
    .get<RawPaged<RawOrderListItem>>('/orders', {
      params: {
        customerName: customerName || undefined,
        statusUid: statusUid || undefined,
        pageNo: page,
        pageSize: size,
      },
    })
    .then((r) => ({
      totalElements: r.data.totalElements,
      totalPages: r.data.totalPages,
      pageNumber: r.data.pageNumber,
      last: r.data.last,
      content: r.data.content.map(
        (o): OrderSummary => ({
          uid: o.uid,
          customerName: o.user?.name ?? '—',
          customerMobile: o.user?.mobile ?? '',
          statusName: o.status?.status ?? '',
          orderDate: o.orderDate ?? null,
          dueDate: o.dueDate ?? null,
          billCount: o.billCount ?? 0,
        })
      ),
    }));

export const getOrderDetails = (orderUid: string) =>
  apiClient.get<RawOrderComplete>(`/orders/uid/${orderUid}`).then((r): OrderDetails => {
    const o = r.data.order;
    return {
      uid: o.uid,
      userUid: o.user?.uid ?? '',
      customerName: o.user?.name ?? '—',
      customerMobile: o.user?.mobile ?? '',
      statusName: o.status ?? '',
      orderNumber: o.orderNumber ?? null,
      orderDate: o.orderDate ?? null,
      dueDate: o.dueDate ?? null,
      estimatedCost: o.estimatedCost ?? 0,
      orderItems: (o.orderItems ?? []).map((it): OrderItem => ({
        uid: it.uid,
        orderType: it.orderType,
        comment: it.comment,
        nickname: it.measurement?.nickname ?? null,
        measurement: (it.measurement as OrderItem['measurement']) ?? null,
        sleeves: it.measurement?.sleeves ?? [],
        images: it.images ?? [],
      })),
    };
  });

export const getOrderStatuses = () =>
  apiClient.get<OrderStatus[]>('/order-statuses').then((r) => r.data);

export interface UpdateOrderPayload {
  userUid: string;
  dueDate: string | null;
  estimatedCost: number;
  statusUid: string;
}

export const updateOrder = (orderUid: string, payload: UpdateOrderPayload) =>
  apiClient.put(`/orders/uid/${orderUid}`, payload).then((r) => r.data);

export const deleteOrder = (orderUid: string) =>
  apiClient.delete(`/orders/uid/${orderUid}`).then((r) => r.data);

// ---- Previous measurements (camelCase keys, same as detail measurement) ----
export interface PreviousMeasurement {
  uid: string;
  nickname: string | null;
  hasSleeve: boolean;
  sleeves: SleeveMeasurement[] | null;
  createdAt: string;
  [key: string]: unknown;
}

export const getPreviousMeasurements = (userUid: string, orderTypeUid: string) =>
  apiClient
    .get<{ measurements: PreviousMeasurement[] }>('/measurements/previous', {
      params: { userUid, orderTypeUid },
    })
    .then((r) => r.data.measurements);

// ---- Materials ----
export interface MaterialResponse {
  id: number;
  orderUid: string;
  orderItemUid: string;
  description: string;
  amount: number | null;
  isPurchased: boolean;
}

export interface MaterialInput {
  id?: number;
  description: string;
  amount: number | null;
  isPurchased: boolean;
}

export const getOrderItemMaterials = (orderItemUid: string) =>
  apiClient.get<MaterialResponse[]>(`/order-item-materials/order-item/${orderItemUid}`).then((r) => r.data);

export const updateOrderItemMaterials = (orderItemUid: string, materials: MaterialInput[]) =>
  apiClient
    .put('/order-item-materials/update', { orderItemUid, materials })
    .then((r) => r.data);

export interface Customer {
  uid: string;
  name: string;
  mobile: string;
}

export const getCustomers = () =>
  apiClient.get<Customer[]>('/users').then((r) => r.data);

export interface CreateOrderPayload {
  userUid: string;
  dueDate: string;
  estimatedCost: number;
  orderTypeUid: string;
  comment: string;
  nickname: string;
  hasSleeve?: boolean;
  sleeves?: SleeveMeasurement[];
  [key: string]: unknown;
}

// Response of create/add-item endpoints: { order: { uid, orderItems: [{ uid }] } }
interface RawCreateResponse {
  order: { uid: string; orderItems?: { uid: string }[] };
}

export interface CreatedOrderResult {
  orderUid: string;
  orderItemUid: string | null;
}

function extractCreated(data: RawCreateResponse): CreatedOrderResult {
  return {
    orderUid: data.order?.uid ?? '',
    orderItemUid: data.order?.orderItems?.[0]?.uid ?? null,
  };
}

export const createOrder = (payload: CreateOrderPayload) =>
  apiClient.post<RawCreateResponse>('/orders', payload).then((r) => extractCreated(r.data));

export const createOrderItemWithMeasurement = (payload: MeasurementPayload) =>
  apiClient.post<RawCreateResponse>('/order-items/with-measurements', payload).then((r) => extractCreated(r.data));

export const updateOrderItemWithMeasurement = (orderItemUid: string, payload: MeasurementPayload) =>
  apiClient
    .put(`/order-items/uid/${orderItemUid}/with-measurements`, payload)
    .then((r) => r.data);
