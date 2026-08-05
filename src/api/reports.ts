import apiClient from './client';

export interface ReportTotals {
  billedAmount: number;
  billCount: number;
  averageBill: number;
  orderValue: number;
  orderEstimatedValue: number;
  orderCount: number;
  ordersWithoutAmount: number;
}

export interface MonthlyPoint {
  month: number;
  label: string;
  billedAmount: number;
  orderValue: number;
  orderCount: number;
}

export interface NamedAmount { name: string; amount: number }
export interface NamedCount { name: string; count: number }

export interface CustomerTotal {
  userUid: string;
  name: string;
  amount: number;
  orderCount: number;
}

export interface BillReportSummary {
  year: number;
  month: number | null;
  totals: ReportTotals;
  byMonth: MonthlyPoint[];
  byOrderType: NamedAmount[];
  byStatus: NamedCount[];
  topCustomers: CustomerTotal[];
  availableYears: number[];
}

export interface BillListItem {
  uid: string;
  billNumber: number;
  orderUid: string;
  customerName: string;
  totalAmount: number;
  itemCount: number;
  createdAt: string;
}

export interface Paged<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  hasNext: boolean;
  hasPrevious: boolean;
}

export const getBillReportSummary = (year?: number, month?: number | null) =>
  apiClient
    .get<BillReportSummary>('/reports/bills-summary', {
      params: { year, month: month ?? undefined },
    })
    .then((r) => r.data);

export const getBillList = (
  year: number | undefined,
  month: number | null | undefined,
  pageNo: number,
  pageSize: number,
) =>
  apiClient
    .get<Paged<BillListItem>>('/reports/bills', {
      params: { year, month: month ?? undefined, pageNo, pageSize },
    })
    .then((r) => r.data);
