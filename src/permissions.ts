import apiClient from './api/client';

export interface Permission {
  feature: string;
  action: string;
}

const STORAGE_KEY = 'permissions';

let cache: Permission[] | null = null;
let cacheRead = false;

function read(): Permission[] | null {
  if (!cacheRead) {
    const raw = localStorage.getItem(STORAGE_KEY);
    cache = raw ? safeParse(raw) : null;
    cacheRead = true;
  }
  return cache;
}

function safeParse(raw: string): Permission[] | null {
  try {
    return JSON.parse(raw) as Permission[];
  } catch {
    return null;
  }
}

export function setPermissions(perms: Permission[]) {
  cache = perms;
  cacheRead = true;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(perms));
}

export function clearPermissions() {
  cache = null;
  cacheRead = true;
  localStorage.removeItem(STORAGE_KEY);
}

// Fetch the current user's permissions for a boutique and cache them.
export async function loadPermissions(boutiqueUid: string): Promise<void> {
  try {
    const { data } = await apiClient.get<Permission[]>('/roles/my-permissions', {
      params: { boutiqueUid },
    });
    setPermissions(data);
  } catch {
    // leave unset → best-effort allow-all; backend still enforces via @PreAuthorize
  }
}

export function arePermissionsLoaded(): boolean {
  return read() !== null;
}

/**
 * A customer-style role: `self:view` and nothing else. They see their own orders,
 * bills and measurements, and can change nothing.
 */
export function isSelfOnly(): boolean {
  const perms = read();
  return !!perms && perms.some((p) => p.feature === 'self');
}

// What "own records only" lets you read. Everything else stays closed, and no
// action other than viewing is ever allowed.
const SELF_VIEWABLE = ['orders', 'bills', 'measurements'];

/**
 * Best-effort UI gate, mirroring the Android PermissionManager:
 * if permissions haven't been loaded, allow (server still enforces).
 */
export function can(feature: string, action: string): boolean {
  const perms = read();
  if (!perms) return true;
  // Self-scoped users hold only `self:view`, but the pages gate on the ordinary
  // feature names. Translate here so every screen reads correctly without each one
  // having to know about scopes — the server narrows the rows to their own.
  if (isSelfOnly()) {
    return action === 'view' && SELF_VIEWABLE.includes(feature);
  }
  return perms.some((p) => p.feature === feature && p.action === action);
}
