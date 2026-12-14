import React, { createContext, useContext, useState, useCallback } from 'react'
import type { AuthState, Boutique } from '../types'

interface AuthContextValue {
  auth: AuthState | null
  setAuth: (auth: AuthState) => void
  switchBoutique: (boutique: Boutique) => void
  logout: () => void
  isLoggedIn: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

const loadFromStorage = (): AuthState | null => {
  const token = localStorage.getItem('token')
  const userUid = localStorage.getItem('userUid')
  const userName = localStorage.getItem('userName')
  const boutiqueUid = localStorage.getItem('boutiqueUid')
  const boutiqueName = localStorage.getItem('boutiqueName')
  const isSuperAdmin = localStorage.getItem('isSuperAdmin') === '1'
  // userName may legitimately be blank: accounts are created by a boutique and the
  // person sets their own name on first sign-in, so it must not gate the session.
  if (token && userUid && boutiqueUid && boutiqueName) {
    return { token, userUid, userName: userName ?? '', boutiqueUid, boutiqueName, isSuperAdmin }
  }
  return null
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [auth, setAuthState] = useState<AuthState | null>(loadFromStorage)

  const setAuth = useCallback((state: AuthState) => {
    localStorage.setItem('token', state.token)
    localStorage.setItem('userUid', state.userUid)
    localStorage.setItem('userName', state.userName)
    localStorage.setItem('boutiqueUid', state.boutiqueUid)
    localStorage.setItem('boutiqueName', state.boutiqueName)
    localStorage.setItem('isSuperAdmin', state.isSuperAdmin ? '1' : '0')
    setAuthState(state)
  }, [])

  // Switch the active boutique context. Navigates to home so every page refetches
  // with the new X-Boutique-ID header.
  const switchBoutique = useCallback((boutique: Boutique) => {
    localStorage.setItem('boutiqueUid', boutique.uid)
    localStorage.setItem('boutiqueName', boutique.name)
    window.location.href = '/'
  }, [])

  const logout = useCallback(() => {
    localStorage.clear()
    setAuthState(null)
  }, [])

  return (
    <AuthContext.Provider value={{ auth, setAuth, switchBoutique, logout, isLoggedIn: auth !== null }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
