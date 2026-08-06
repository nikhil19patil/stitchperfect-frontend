import apiClient from './client';

export interface WorkType {
  uid: string;
  name: string;
  defaultAmount: number | null;
}

export interface WorkEntry {
  uid: string;
  employeeUid: string;
  employeeName: string | null;
  workTypeUid: string;
  workTypeName: string | null;
  workDate: string; // yyyy-MM-dd
  quantity: number;
  amount: number | null;
  comments: string | null;
  status: string; // pending | approved | rejected
  approvedByUid: string | null;
  approvedAt: string | null;
  createdAt: string;
  orderUid: string | null;
}

export interface BoutiqueMember {
  uid: string;
  name: string;
  mobile: string;
  roleName: string;
}

export interface WorkOrderSummary {
  uid: string;
  customerName: string | null;
  orderDate: string | null;
}

export interface CreateWorkEntryPayload {
  workTypeUid: string;
  workDate: string;
  quantity: number;
  amount: number | null;
  comments: string | null;
  employeeUid?: string | null;
  orderUid?: string | null;
}

export interface UpdateWorkEntryPayload {
  workTypeUid: string;
  workDate: string;
  quantity: number;
  amount: number | null;
  comments: string | null;
  // Always sent: null unlinks the order. Omitting it leaves the existing link alone.
  orderUid: string | null;
}

export const getWorkTypes = () =>
  apiClient.get<WorkType[]>('/work/types').then((r) => r.data);

export const getWorkEntries = () =>
  apiClient.get<WorkEntry[]>('/work/entries').then((r) => r.data);

export const getBoutiqueMembers = () =>
  apiClient.get<BoutiqueMember[]>('/v2/boutiques/members').then((r) => r.data);

export const getWorkOrders = () =>
  apiClient.get<WorkOrderSummary[]>('/work/order-list').then((r) => r.data);

export const createWorkEntry = (payload: CreateWorkEntryPayload) =>
  apiClient.post<WorkEntry>('/work/entries', payload).then((r) => r.data);

export const updateWorkEntry = (uid: string, payload: UpdateWorkEntryPayload) =>
  apiClient.put<WorkEntry>(`/work/entries/${uid}`, payload).then((r) => r.data);

export const approveWorkEntry = (uid: string, amount: number | null) =>
  apiClient.put<WorkEntry>(`/work/entries/${uid}/approve`, { amount }).then((r) => r.data);

export const rejectWorkEntry = (uid: string) =>
  apiClient.put<WorkEntry>(`/work/entries/${uid}/reject`, {}).then((r) => r.data);

export const deleteWorkEntry = (uid: string) =>
  apiClient.delete(`/work/entries/${uid}`).then((r) => r.data);
