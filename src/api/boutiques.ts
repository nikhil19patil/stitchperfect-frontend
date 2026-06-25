import { apiClient } from './client'
import type { Boutique } from '../types'

export const getAccessibleBoutiques = () =>
  apiClient.get<Boutique[]>('/v2/boutiques/accessible').then((r) => r.data)
