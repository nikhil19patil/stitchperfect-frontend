import apiClient from './client';

export interface BillItem {
  uid: string;
  orderItemUid: string;
  orderTypeName: string | null;
  nickname: string | null;
  remark: string | null;
  price: number;
}

export interface Bill {
  uid: string;
  orderUid: string;
  billNumber: number;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  items: BillItem[];
}

export interface BillItemInput {
  orderItemUid: string;
  remark: string | null;
  price: number;
}

export const getBillsForOrder = (orderUid: string) =>
  apiClient.get<Bill[]>('/bills', { params: { orderUid } }).then((r) => r.data);

export const createBill = (orderUid: string, items: BillItemInput[]) =>
  apiClient.post<Bill>('/bills', { orderUid, items }).then((r) => r.data);

export const updateBill = (uid: string, items: BillItemInput[]) =>
  apiClient.put<Bill>(`/bills/uid/${uid}`, { items }).then((r) => r.data);

export const deleteBill = (uid: string) =>
  apiClient.delete(`/bills/uid/${uid}`).then((r) => r.data);
