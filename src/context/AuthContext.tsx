import React, { createContext, useContext, useState, useCallback } from 'react'
import type { AuthState } from '../types'

interface AuthContextValue {
  auth: AuthState | null
  setAuth: (auth: AuthState) => void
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
  if (token && userUid && userName && boutiqueUid && boutiqueName) {
    return { token, userUid, userName, boutiqueUid, boutiqueName }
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
    setAuthState(state)
  }, [])

  const logout = useCallback(() => {
    localStorage.clear()
    setAuthState(null)
  }, [])

  return (
    <AuthContext.Provider value={{ auth, setAuth, logout, isLoggedIn: auth !== null }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
