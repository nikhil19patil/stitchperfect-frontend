import { apiClient } from './client'

/** One order type's custom measurement sequence (field keys). Empty = use the app default. */
export interface MeasurementOrder {
  orderTypeUid: string
  orderTypeName: string
  order: string[]
}

/** Saved measurement sequences for every order type in the caller's boutique. */
export async function getBoutiqueMeasurementOrders(): Promise<MeasurementOrder[]> {
  const { data } = await apiClient.get<MeasurementOrder[]>('/order-type-measurement-settings/my-boutique')
  return data
}

/** Replace the measurement sequence for one order type (admin only). */
export async function saveMeasurementOrder(orderTypeUid: string, order: string[]): Promise<void> {
  await apiClient.put(`/order-type-measurement-settings/order-type/${orderTypeUid}`, { order })
}
