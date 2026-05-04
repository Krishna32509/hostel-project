import { createContext, useContext, useState, useCallback } from 'react'
import api from '../api/client'
const AuthCtx = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hms_user')) } catch { return null }
  })
  const login = useCallback(async (id, password, role) => {
    const { data } = await api.post('/auth/login', { id, password, role })
    localStorage.setItem('hms_token', data.token)
    localStorage.setItem('hms_user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }, [])
  const logout = useCallback(() => {
    localStorage.removeItem('hms_token')
    localStorage.removeItem('hms_user')
    setUser(null)
  }, [])
  return <AuthCtx.Provider value={{ user, login, logout }}>{children}</AuthCtx.Provider>
}
export const useAuth = () => useContext(AuthCtx)
