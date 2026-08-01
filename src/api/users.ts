import { apiClient } from './client'
import type { UserResponse } from '../types'

export const getUsers = () =>
  apiClient.get<UserResponse[]>('/users').then((r) => r.data)

// Staff of the CURRENT boutique only (members = users holding a role here).
export const getAllUsers = () =>
  apiClient.get<UserResponse[]>('/users/all').then((r) => r.data)

// Every staff user across the platform — super admin only. Used for picking a
// boutique owner and granting super admin.
export const getAllStaff = () =>
  apiClient.get<UserResponse[]>('/users/staff').then((r) => r.data)

export interface CreateStaffPayload {
  name: string
  mobile: string
  /** Only used when the mobile is new — an existing person keeps their password. */
  password?: string
  email?: string
  roleUid: string
}

// Adds someone to the current boutique with the given role. If that mobile already
// has an account — perhaps in another boutique — it is reused rather than duplicated,
// and the returned message says so.
export const createStaff = (payload: CreateStaffPayload) =>
  apiClient.post<{ uid: string; mobile: string; message: string }>('/users/staff', payload)
    .then((r) => r.data)

// Adds someone who ALREADY exists in the system to this boutique. Their single
// account gains another membership — they are never duplicated. Omit roleUid to add
// them as a customer only. A mobile number is required because other boutiques'
// people are deliberately not browsable.
export const addExistingStaff = (mobile: string, roleUid?: string) =>
  apiClient.post<{ name: string; message: string }>('/users/staff/existing', { mobile, roleUid })
    .then((r) => r.data)

// A person's own name — accounts are created by a boutique, so this starts blank.
export const updateOwnProfile = (name: string) =>
  apiClient.put<{ name: string }>('/users/me', { name }).then((r) => r.data)

// Drops their membership and every role in the CURRENT boutique. Their account,
// other boutiques and order history are untouched.
export const removeFromBoutique = (userUid: string) =>
  apiClient.delete(`/users/${userUid}/boutique`).then((r) => r.data)

export const resetUserPassword = (userUid: string, newPassword: string) =>
  apiClient.put(`/users/uid/${userUid}/reset-password`, { newPassword }).then((r) => r.data)
