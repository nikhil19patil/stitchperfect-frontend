import { apiClient } from './client'
import type { LoginResponse } from '../types'

export const login = (mobile: string, password: string) =>
  apiClient.post<LoginResponse>('/users/login', { mobile, password }).then((r) => r.data)
