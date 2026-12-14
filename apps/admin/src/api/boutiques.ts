import { apiClient } from './client'
import type { Boutique, WhatsappTemplate, BoutiquePayment } from '../types'

// Boutiques for the logged-in user. No specific permission required —
// super admins get every active boutique.
export const getMyBoutiques = () =>
  apiClient.get<Boutique[]>('/v2/boutiques/my').then((r) => r.data)

// Boutiques this user can ADMINISTER. The admin panel manages roles and settings,
// so a boutique where they're only e.g. a Viewer is excluded — switching into it
// would just produce permission errors. Super admins still get everything.
export const getAdminBoutiques = () =>
  apiClient
    .get<Boutique[]>('/v2/boutiques/my', {
      params: { feature: 'boutique-settings', action: 'view' },
    })
    .then((r) => r.data)

// Every boutique the user belongs to, disabled ones included. Used only to explain an
// empty result at login — a switched-off boutique looks identical to no access at all.
export const getMyBoutiquesIncludingInactive = () =>
  apiClient
    .get<Boutique[]>('/v2/boutiques/my', { params: { includeInactive: true } })
    .then((r) => r.data)

// Legacy variant (requires boutique-settings:view)
export const getAccessibleBoutiques = () =>
  apiClient.get<Boutique[]>('/v2/boutiques/accessible').then((r) => r.data)

export interface NewOwner {
  name: string
  mobile: string
  password: string
  email?: string
}

// Super admin only. Creates a fully-seeded boutique (roles + catalogs cloned from
// the default boutique). Its first user — an existing staff member OR a brand-new
// login — is assigned the Admin role.
export const createBoutique = (name: string, owner: { ownerUserUid?: string; newOwner?: NewOwner }) =>
  apiClient.post<Boutique>('/v2/boutiques', { name, ...owner }).then((r) => r.data)

// Super admin only. Every boutique including disabled ones (management screen).
export const getAllBoutiques = () =>
  apiClient.get<Boutique[]>('/v2/boutiques/all').then((r) => r.data)

// The current boutique, including its logo URL.
export const getCurrentBoutique = () =>
  apiClient.get<Boutique>('/v2/boutiques/current').then((r) => r.data)

// Upload this boutique's logo. Stored under a key derived from the boutique uid, so
// re-uploading replaces the same object — no duplicate or orphaned images.
export const uploadBoutiqueLogo = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  // Let the browser set the multipart boundary.
  return apiClient
    .post<Boutique>('/v2/boutiques/logo', form, { headers: { 'Content-Type': undefined as unknown as string } })
    .then((r) => r.data)
}

export const removeBoutiqueLogo = () =>
  apiClient.delete<Boutique>('/v2/boutiques/logo').then((r) => r.data)

// Rename or enable/disable a boutique (owner or super admin).
export const updateBoutique = (id: number, name: string, status: 'active' | 'inactive') =>
  apiClient.put<Boutique>(`/v2/boutiques/${id}`, { name, status }).then((r) => r.data)

// Delete a redundant/empty boutique. Super admin only; requires the caller's own
// password. Fails (409) if the boutique holds any real data beyond seeded defaults.
export const deleteBoutique = (id: number, password: string) =>
  apiClient.post<{ message: string }>(`/v2/boutiques/${id}/delete`, { password }).then((r) => r.data)

export interface PendingSignup {
  boutiqueId: number
  boutiqueUid: string
  boutiqueName: string
  createdAt: string
  ownerName: string
  ownerMobile: string
  ownerEmail?: string | null
}

// Self-signups awaiting activation, with the owner's contact details. Super admin only.
export const getPendingSignups = () =>
  apiClient.get<PendingSignup[]>('/v2/boutiques/pending').then((r) => r.data)

// Activate a pending signup and start its trial from today. Returns the boutique
// (with the new subscriptionExpiryDate). Super admin only.
export const activateBoutique = (id: number) =>
  apiClient.post<Boutique>(`/v2/boutiques/${id}/activate`, {}).then((r) => r.data)

// ── Subscription (super admin only) ──

// Record an offline payment and extend the expiry. Returns the updated boutique.
export const recordPayment = (
  id: number,
  payload: { amount: number; paidOn: string; method?: string; note?: string; extendsTo: string },
) => apiClient.post<Boutique>(`/v2/boutiques/${id}/payments`, payload).then((r) => r.data)

// Set/override the subscription expiry directly.
export const setExpiry = (id: number, expiryDate: string) =>
  apiClient.put<Boutique>(`/v2/boutiques/${id}/subscription`, { expiryDate }).then((r) => r.data)

// Payment history for a boutique (keyed by uid).
export const getPayments = (uid: string) =>
  apiClient.get<BoutiquePayment[]>(`/v2/boutiques/${uid}/payments`).then((r) => r.data)

// Set (or clear, with '') this boutique's Instagram handle. Returns the updated boutique.
export const updateInstagramHandle = (instagramHandle: string) =>
  apiClient
    .put<Boutique>('/v2/boutiques/instagram-handle', { instagramHandle })
    .then((r) => r.data)

// Set (or clear, with '') this boutique's address + contact number (shown on PDFs).
export const updateContactDetails = (address: string, contactNumber: string) =>
  apiClient
    .put<Boutique>('/v2/boutiques/contact-details', { address, contactNumber })
    .then((r) => r.data)

// WhatsApp message templates for the current boutique.
export const getWhatsappTemplates = () =>
  apiClient.get<WhatsappTemplate[]>('/v2/boutiques/whatsapp-templates').then((r) => r.data)

export const createWhatsappTemplate = (title: string, body: string) =>
  apiClient
    .post<WhatsappTemplate>('/v2/boutiques/whatsapp-templates', { title, body })
    .then((r) => r.data)

export const updateWhatsappTemplate = (uid: string, title: string, body: string) =>
  apiClient
    .put<WhatsappTemplate>(`/v2/boutiques/whatsapp-templates/${uid}`, { title, body })
    .then((r) => r.data)

export const deleteWhatsappTemplate = (uid: string) =>
  apiClient.delete(`/v2/boutiques/whatsapp-templates/${uid}`).then((r) => r.data)
