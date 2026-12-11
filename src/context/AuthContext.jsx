import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiFetch, getStoredToken, setStoredToken } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  useEffect(() => {
    let cancelled = false
    if (!token) {
      setUser(null)
      setLoading(false)
      return undefined
    }

    setLoading(true)
    apiFetch('/auth/me', { token })
      .then((res) => {
        if (!cancelled) {
          setUser(res?.data?.user || null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStoredToken('')
          setToken('')
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [token])

  const login = useCallback(async (email, password) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email, password },
      token: '',
    })
    const nextToken = res?.data?.token || ''
    const nextUser = res?.data?.user || null
    setStoredToken(nextToken)
    setToken(nextToken)
    setUser(nextUser)
    return nextUser
  }, [])

  const register = useCallback(async ({ name, email, password, phone }) => {
    const body = { name, email, password }
    if (phone && phone.trim()) body.phone = phone.trim()
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body,
      token: '',
    })
    const nextToken = res?.data?.token || ''
    const nextUser = res?.data?.user || null
    setStoredToken(nextToken)
    setToken(nextToken)
    setUser(nextUser)
    return nextUser
  }, [])

  const updateProfile = useCallback(async (updates) => {
    const res = await apiFetch('/auth/me', {
      method: 'PATCH',
      body: updates,
    })
    const nextUser = res?.data?.user || null
    if (nextUser) setUser(nextUser)
    return nextUser
  }, [])

  const refreshUser = useCallback(async () => {
    const currentToken = getStoredToken()
    if (!currentToken) return null
    const res = await apiFetch('/auth/me', { token: currentToken })
    const nextUser = res?.data?.user || null
    setUser(nextUser)
    return nextUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch {
      /* ignore network errors on logout */
    }
    setStoredToken('')
    setToken('')
    setUser(null)
  }, [])

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    updateProfile,
    refreshUser,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
