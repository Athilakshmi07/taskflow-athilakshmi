import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { initDb, mockApi } from '../api/mock'
import type { User } from '../types'

// ── Types ────────────────────────────────────────────────────────

interface AuthContextValue {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

// ── Context ──────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null)

// ── Hook ─────────────────────────────────────────────────────────

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

// ── Provider ─────────────────────────────────────────────────────

const TOKEN_KEY = 'tf_token'
const USER_KEY = 'tf_user'

const getStoredUser = (): User | null => {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return null
    const payload = JSON.parse(atob(token)) as { sub: string; exp: number }
    if (payload.exp < Date.now()) {
      localStorage.removeItem(TOKEN_KEY)
      return null
    }
    const stored = localStorage.getItem(USER_KEY)
    return stored ? (JSON.parse(stored) as User) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  initDb()

  const [token, setToken] = useState<string | null>(localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState<User | null>(getStoredUser())

  const setAuth = (nextToken: string, nextUser: User) => {
    setToken(nextToken)
    setUser(nextUser)
    localStorage.setItem(TOKEN_KEY, nextToken)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
  }

  const login = useCallback(async (email: string, password: string) => {
    const res = await mockApi.login(email, password)
    setAuth(res.token, res.user)
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await mockApi.register(name, email, password)
    setAuth(res.token, res.user)
  }, [])

  const logout = () => {
    setToken(null)
    setUser(null)
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, isAuthenticated: Boolean(token), login, register, logout }),
    [login, register, token, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
