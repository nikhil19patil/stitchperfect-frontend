import { apiClient } from './client'
import type { UserResponse } from '../types'

export const getUsers = () =>
  apiClient.get<UserResponse[]>('/users').then((r) => r.data)

export const getAllUsers = () =>
  apiClient.get<UserResponse[]>('/users/all').then((r) => r.data)

export const resetUserPassword = (userUid: string, newPassword: string) =>
  apiClient.put(`/users/uid/${userUid}/reset-password`, { newPassword }).then((r) => r.data)
