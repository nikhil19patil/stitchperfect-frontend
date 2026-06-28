import apiClient from './client';

export interface Customer {
  id: number;
  uid: string;
  name: string;
  mobile: string;
  email: string | null;
  alternate_mobile: string | null;
  address: string | null;
  reference: string | null;
  status: string;
}

export interface CustomerPayload {
  name: string;
  mobile: string;
  email: string;
  alternate_mobile: string | null;
  address: string | null;
  reference: string | null;
  status: string;
}

export const listCustomers = () =>
  apiClient.get<Customer[]>('/users').then((r) => r.data);

export const createCustomer = (payload: CustomerPayload) =>
  apiClient.post('/users/create', payload).then((r) => r.data);

export const updateCustomer = (uid: string, payload: CustomerPayload) =>
  apiClient.put(`/users/uid/${uid}`, payload).then((r) => r.data);
