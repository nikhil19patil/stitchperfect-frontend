import apiClient from './client';

export interface BillItem {
  uid: string;
  orderItemUid: string;
  name: string;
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
  name: string | null;
  remark: string | null;
  price: number;
}

export const getBillsForOrder = (orderUid: string) =>
  apiClient.get<Bill[]>('/bills', { params: { orderUid } }).then((r) => r.data);

// billDate is an optional ISO date (yyyy-MM-dd); omitted/null = today. Lets a bill be
// backdated when it couldn't be generated on the correct day.
export const createBill = (orderUid: string, items: BillItemInput[], billDate?: string | null) =>
  apiClient.post<Bill>('/bills', { orderUid, items, billDate }).then((r) => r.data);

export const updateBill = (uid: string, items: BillItemInput[], billDate?: string | null) =>
  apiClient.put<Bill>(`/bills/uid/${uid}`, { items, billDate }).then((r) => r.data);

export const deleteBill = (uid: string) =>
  apiClient.delete(`/bills/uid/${uid}`).then((r) => r.data);
