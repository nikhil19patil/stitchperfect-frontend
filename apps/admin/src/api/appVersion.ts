import { apiClient } from './client'

// Server-driven app update gate. Super-admin only (except the public /app/version check,
// which the apps call — not used here). See AppVersionController on the backend.

export interface AppVersionConfig {
  platform: string
  latestVersionCode: number
  latestVersionName: string
  minVersionCode: number
  updateMessage: string | null
  storeUrl: string
  updatedAt: string
}

export interface AppVersionConfigInput {
  latestVersionCode: number
  latestVersionName: string
  minVersionCode: number
  updateMessage: string | null
  storeUrl: string
}

export const getAppVersionConfig = (platform = 'android') =>
  apiClient.get<AppVersionConfig>('/app/version/config', { params: { platform } }).then((r) => r.data)

export const updateAppVersionConfig = (input: AppVersionConfigInput, platform = 'android') =>
  apiClient.put<AppVersionConfig>('/app/version/config', input, { params: { platform } }).then((r) => r.data)
