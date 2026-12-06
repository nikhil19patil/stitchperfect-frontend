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
  isSuperAdmin?: boolean
  // Set by /users/all (boutique user list): what this person is today.
  isCustomer?: boolean
  canLogIn?: boolean
}

export interface LoginResponse {
  token: string
  user: UserResponse
  message: string
}

export interface SuperAdmin {
  uid: string
  name: string
  mobile: string
  email?: string
  status: string
  isSelf: boolean
}

export interface Boutique {
  id: number
  uid: string
  name: string
  status: string
  logoUrl?: string | null
  instagramHandle?: string | null
  address?: string | null
  contactNumber?: string | null
  subscriptionExpiryDate?: string | null
  subscriptionActive?: boolean
}

export interface BoutiquePayment {
  uid: string
  amount: number
  paidOn: string
  method?: string | null
  note?: string | null
  extendsTo: string
  createdAt: string
}

export interface WhatsappTemplate {
  uid: string
  title: string
  body: string
  sortOrder: number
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
  | 'reports'
  | 'schedule'
  | 'gallery'
  | 'self'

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
  // Boutique-wide turnover — a bigger disclosure than one order's bill, so it is
  // separate from `bills` and off by default for every role except Admin.
  { key: 'reports',           label: 'Reports & Revenue', actions: ['view'] },
  // Delivery planning view (open orders by due date + the dashboard "Upcoming Deliveries").
  { key: 'schedule',          label: 'Delivery Schedule', actions: ['view'] },
  // Image gallery — all order images in one place, grouped by order (customer + date).
  { key: 'gallery',           label: 'Image Gallery',     actions: ['view'] },
]

export const ALL_ACTIONS: Action[] = ['view', 'add', 'edit', 'delete', 'approve']

/**
 * `self` is a RESTRICTING permission, not another feature: a role holding it sees only
 * the holder's own orders, bills and measurements. It is kept out of FEATURES so the
 * matrix's row/column "select all" shortcuts can never grant it by accident — the
 * backend rejects a role that mixes it with boutique-wide permissions anyway.
 */
export const SELF_FEATURE: Feature = 'self'
export const SELF_PERMISSION: Permission = { feature: 'self', action: 'view' }

export const isSelfOnlyRole = (permissions: Permission[]): boolean =>
  permissions.some((p) => p.feature === SELF_FEATURE)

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
  isSuperAdmin: boolean
}
