import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Attach auth headers on every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  const userUid = localStorage.getItem('userUid')
  const boutiqueUid = localStorage.getItem('boutiqueUid')

  if (token) config.headers['Authorization'] = `Bearer ${token}`
  if (userUid) config.headers['X-User-ID'] = userUid
  if (boutiqueUid) config.headers['X-Boutique-ID'] = boutiqueUid

  return config
})

// Redirect to login on 401 — except when the sign-in request itself is what failed.
// There a 401 means "wrong password" and belongs to the login page; redirecting would
// reload it and destroy the error before anyone could read it.
const isSignInRequest = (url?: string) => !!url && url.includes('/users/login')

apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && !isSignInRequest(error.config?.url)) {
      // Only call it an expired session if there was one to expire.
      const hadSession = !!localStorage.getItem('token')
      localStorage.clear()
      window.location.href = hadSession ? '/login?expired=1' : '/login'
    }
    return Promise.reject(error)
  }
)
