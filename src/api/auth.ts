import apiClient from './client';

export interface UserResponse {
  id: number;
  uid: string;
  name: string;
  mobile: string;
  email?: string;
  status: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
  message: string;
}

export interface Boutique {
  id: number;
  uid: string;
  name: string;
  status: string;
}

export const login = (mobile: string, password: string) =>
  apiClient.post<LoginResponse>('/users/login', { mobile, password }).then((r) => r.data);

// Lists boutiques for the logged-in user. Uses /my (no permission required, works
// for any authenticated user) rather than /accessible (which needs boutique-settings:view
// and 403s for restricted roles like Viewer).
export const getAccessibleBoutiques = () =>
  apiClient.get<Boutique[]>('/v2/boutiques/my').then((r) => r.data);

export const changePassword = (currentPassword: string, newPassword: string) =>
  apiClient.put('/users/me/password', { currentPassword, newPassword }).then((r) => r.data);
