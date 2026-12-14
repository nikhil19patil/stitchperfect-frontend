import apiClient from './client';

export interface UserResponse {
  id: number;
  uid: string;
  name: string;
  mobile: string;
  email?: string;
  status: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
  message: string;
}

export interface Boutique {
  id: number;
  uid: string;
  name: string;
  status: string;
  logoUrl?: string | null;
  instagramHandle?: string | null;
  address?: string | null;
  contactNumber?: string | null;
  subscriptionExpiryDate?: string | null;
  subscriptionActive?: boolean;
}

export const login = (mobile: string, password: string) =>
  apiClient.post<LoginResponse>('/users/login', { mobile, password }).then((r) => r.data);

export interface BoutiqueSignupPayload {
  boutiqueName: string;
  ownerName: string;
  mobile: string;
  password: string;
  email?: string;
}

export interface BoutiqueSignupResponse {
  boutiqueUid: string;
  boutiqueName: string;
  mobile: string;
  trialEndsOn?: string | null;
  message: string;
}

// Public self-service signup: creates a new boutique with the caller as its first Admin,
// on a free trial. No auth. The caller then logs in with the same credentials.
export const signupBoutique = (payload: BoutiqueSignupPayload) =>
  apiClient.post<BoutiqueSignupResponse>('/v2/boutiques/signup', payload).then((r) => r.data);

// Lists boutiques for the logged-in user. Uses /my (no permission required, works
// for any authenticated user) rather than /accessible (which needs boutique-settings:view
// and 403s for restricted roles like Viewer).
export const getAccessibleBoutiques = () =>
  apiClient.get<Boutique[]>('/v2/boutiques/my').then((r) => r.data);

// Same list, disabled boutiques included. Used only to explain an empty result at
// login: belonging to a switched-off boutique is not the same as having no access.
export const getMyBoutiquesIncludingInactive = () =>
  apiClient
    .get<Boutique[]>('/v2/boutiques/my', { params: { includeInactive: true } })
    .then((r) => r.data);

// Accounts are created by a boutique, so a person's own name starts blank until
// they set it here. Boutique labels for them are separate and unaffected.
export const updateOwnProfile = (name: string) =>
  apiClient.put('/users/me', { name }).then((r) => r.data);

// The current boutique, including a freshly-signed logo URL. Fetched when generating
// a bill rather than reused from login: stored URLs go stale when the logo changes,
// and object-storage URLs expire.
export const getCurrentBoutique = () =>
  apiClient.get<Boutique>('/v2/boutiques/current').then((r) => r.data);

// A boutique's WhatsApp message templates, managed in the admin Boutique Settings.
// Bodies use {customer}/{boutique} placeholders, substituted before sending.
export interface WhatsappTemplate {
  uid: string;
  title: string;
  body: string;
  sortOrder: number;
}

export const getWhatsappTemplates = () =>
  apiClient.get<WhatsappTemplate[]>('/v2/boutiques/whatsapp-templates').then((r) => r.data);

export const changePassword = (currentPassword: string, newPassword: string) =>
  apiClient.put('/users/me/password', { currentPassword, newPassword }).then((r) => r.data);
