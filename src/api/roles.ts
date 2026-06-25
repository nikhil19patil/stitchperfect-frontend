import { apiClient } from './client'
import type { Role, Permission, RoleUser } from '../types'

export const getRoles = (boutiqueUid: string) =>
  apiClient.get<Role[]>('/roles', { params: { boutiqueUid } }).then((r) => r.data)

export const getRole = (uid: string) =>
  apiClient.get<Role>(`/roles/${uid}`).then((r) => r.data)

export const createRole = (name: string, boutiqueUid: string, permissions: Permission[]) =>
  apiClient.post<Role>('/roles', { name, boutiqueUid, permissions }).then((r) => r.data)

export const updateRoleName = (uid: string, name: string) =>
  apiClient.put<Role>(`/roles/${uid}/name`, { name }).then((r) => r.data)

export const setRolePermissions = (uid: string, permissions: Permission[]) =>
  apiClient.put(`/roles/${uid}/permissions`, { permissions }).then((r) => r.data)

export const deleteRole = (uid: string) =>
  apiClient.delete(`/roles/${uid}`)

export const assignRoleToUser = (roleUid: string, userUid: string, boutiqueUid: string) =>
  apiClient.post(`/roles/${roleUid}/users`, { userUid, boutiqueUid }).then((r) => r.data)

export const removeRoleFromUser = (roleUid: string, userUid: string, boutiqueUid: string) =>
  apiClient.delete(`/roles/${roleUid}/users/${userUid}`, { params: { boutiqueUid } })

export const getRolesForUser = (userUid: string) =>
  apiClient.get<RoleUser[]>(`/roles/user/${userUid}`).then((r) => r.data)

export const getUsersForRole = (roleUid: string) =>
  apiClient.get<RoleUser[]>(`/roles/${roleUid}/users`).then((r) => r.data)
