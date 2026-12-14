import { apiClient } from './client'
import type { WorkType } from '../types'

export async function getAllWorkTypes(): Promise<WorkType[]> {
  const { data } = await apiClient.get<WorkType[]>('/work/types/all')
  return data
}

export async function createWorkType(req: { name: string; defaultAmount: number | null }): Promise<WorkType> {
  const { data } = await apiClient.post<WorkType>('/work/types', req)
  return data
}

export async function updateWorkType(
  uid: string,
  req: { name: string; defaultAmount: number | null; isActive: boolean }
): Promise<WorkType> {
  const { data } = await apiClient.put<WorkType>(`/work/types/${uid}`, req)
  return data
}

export async function reorderWorkTypes(orderedUids: string[]): Promise<void> {
  await apiClient.put('/work/types/reorder', { orderedUids })
}
