import apiClient from './client';

export interface Expense {
  uid: string;
  title: string;
  amount: number;
  expenseDate: string;
  note?: string | null;
  createdAt: string;
}

export interface ExpensesPage {
  from: string;
  to: string;
  total: number;
  count: number;
  expenses: Expense[];
}

export interface ExpenseInput {
  title: string;
  amount: number;
  expenseDate: string; // yyyy-MM-dd
  note?: string;
}

// Admin-only (expenses:* permission). Lists expenses in a period with the total.
export const getExpenses = (from: string, to: string) =>
  apiClient.get<ExpensesPage>('/expenses', { params: { from, to } }).then((r) => r.data);

export const createExpense = (input: ExpenseInput) =>
  apiClient.post<Expense>('/expenses', input).then((r) => r.data);

export const updateExpense = (uid: string, input: ExpenseInput) =>
  apiClient.put<Expense>(`/expenses/${uid}`, input).then((r) => r.data);

export const deleteExpense = (uid: string) =>
  apiClient.delete(`/expenses/${uid}`).then((r) => r.data);
