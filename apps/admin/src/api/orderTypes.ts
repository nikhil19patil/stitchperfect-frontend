import { apiClient } from './client'

export interface OrderType {
  uid: string
  name: string
}

/**
 * Order types for the current boutique. The backend returns 404 (not an empty list) when a
 * boutique has none, so that case is normalized to [].
 */
export async function getAllOrderTypes(): Promise<OrderType[]> {
  try {
    const { data } = await apiClient.get<OrderType[]>('/order-types')
    return Array.isArray(data) ? data : []
  } catch (err: any) {
    if (err?.response?.status === 404) return []
    throw err
  }
}
