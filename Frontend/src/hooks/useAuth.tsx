import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { authApi } from '@/api/services'
import type { User } from '@/types'

interface AuthCtx {
  user:    User | null
  loading: boolean
  login:   (email: string, password: string) => Promise<void>
  logout:  () => Promise<void>
  register:(email: string, password: string, full_name: string) => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Rehydrate on mount
  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token) { setLoading(false); return }
    authApi.me()
      .then(setUser)
      .catch(() => localStorage.clear())
      .finally(() => setLoading(false))
  }, [])

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password })
    localStorage.setItem('access_token',  res.access_token)
    localStorage.setItem('refresh_token', res.refresh_token)
    setUser(res.user)
  }

  const register = async (email: string, password: string, full_name: string) => {
    const res = await authApi.register({ email, password, full_name })
    localStorage.setItem('access_token',  res.access_token)
    localStorage.setItem('refresh_token', res.refresh_token)
    setUser(res.user)
  }

  const logout = async () => {
    const rt = localStorage.getItem('refresh_token') ?? undefined
    await authApi.logout(rt).catch(() => {})
    localStorage.clear()
    setUser(null)
  }

  return (
    <Ctx.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </Ctx.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
