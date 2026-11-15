import apiClient from './client';

export interface Material {
  id: number;
  orderUid: string;
  orderItemUid: string;
  orderTypeName: string | null;
  description: string;
  amount: number | null;
  isPurchased: boolean;
}

export interface OrderItemWithMaterials {
  orderItemUid: string;
  orderTypeName: string | null;
  materials: Material[];
}

export interface UnpurchasedMaterialsByOrder {
  orderUid: string;
  orderDate: string | null;
  dueDate: string | null;
  userUid: string | null;
  userName: string | null;
  orderItems: OrderItemWithMaterials[];
}

export interface DeliverySummary {
  overdue: number;
  dueThisWeek: number;
  noDueDate: number;
}

export interface Dashboard {
  totalOrders: number;
  orderCountsByStatus: Record<string, number>;
  activeNonAdminUsers: number;
  unpurchasedMaterialsByOrder: UnpurchasedMaterialsByOrder[];
  deliverySummary: DeliverySummary;
}

export const getDashboard = () =>
  apiClient.get<Dashboard>('/dashboard').then((r) => r.data);

export interface UpdateMaterialPayload {
  orderItemUid: string;
  description: string;
  amount: number | null;
  isPurchased: boolean;
}

export const updateMaterial = (id: number, payload: UpdateMaterialPayload) =>
  apiClient.put(`/order-item-materials/${id}`, payload).then((r) => r.data);
