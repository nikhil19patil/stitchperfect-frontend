import { apiClient } from './client'
import type { SuperAdmin } from '../types'

// All super-admin-only. Super admin is a platform-level flag on the user,
// not a boutique role — see SuperAdminController on the backend.

export const getSuperAdmins = () =>
  apiClient.get<SuperAdmin[]>('/v2/super-admins').then((r) => r.data)

export const promoteSuperAdmin = (userUid: string) =>
  apiClient.post('/v2/super-admins', { userUid }).then((r) => r.data)

export const revokeSuperAdmin = (userUid: string) =>
  apiClient.delete(`/v2/super-admins/${userUid}`).then((r) => r.data)
