export interface UserResponse {
  id: number
  uid: string
  name: string
  mobile: string
  email?: string
  alternate_mobile?: string
  address?: string
  reference?: string
  status: string
}

export interface LoginResponse {
  token: string
  user: UserResponse
  message: string
}

export interface Boutique {
  id: number
  uid: string
  name: string
  status: string
}

export interface Permission {
  feature: Feature
  action: Action
}

export interface Role {
  uid: string
  name: string
  boutiqueUid: string
  permissions: Permission[]
}

export interface RoleUser {
  userUid: string
  roleUid: string
  boutiqueUid: string
}

export type Feature =
  | 'orders'
  | 'users'
  | 'measurements'
  | 'materials'
  | 'dashboard'
  | 'boutique-settings'
  | 'work'
  | 'bills'

export type Action = 'view' | 'add' | 'edit' | 'delete' | 'approve'

export interface FeatureDefinition {
  key: Feature
  label: string
  actions: Action[]
}

export const FEATURES: FeatureDefinition[] = [
  { key: 'orders',            label: 'Orders',            actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'users',             label: 'Users',             actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'measurements',      label: 'Measurements',      actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'materials',         label: 'Materials',         actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'dashboard',         label: 'Dashboard',         actions: ['view'] },
  { key: 'boutique-settings', label: 'Boutique Settings', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'work',              label: 'Work Entries',      actions: ['view', 'add', 'edit', 'delete', 'approve'] },
  { key: 'bills',             label: 'Bills',             actions: ['view', 'add', 'edit', 'delete'] },
]

export const ALL_ACTIONS: Action[] = ['view', 'add', 'edit', 'delete', 'approve']

export interface WorkType {
  uid: string
  name: string
  defaultAmount: number | null
  isActive: boolean
  sortOrder: number
}

export interface AuthState {
  token: string
  userUid: string
  userName: string
  boutiqueUid: string
  boutiqueName: string
}
