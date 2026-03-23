/**
 * Auth Hook - Manage authentication state
 */

import { useEffect, useState, useCallback } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  getCurrentUser,
  signIn,
  signUp,
  signOut,
  onAuthStateChanged,
} from '../lib/authService'

interface UseAuthReturn {
  user: User | null
  isLoading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, fullName: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Check session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const currentUser = await getCurrentUser()
        setUser(currentUser)
      } catch (err) {
        console.error('Auth check failed:', err)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()

    // Subscribe to auth changes
    const unsubscribe = onAuthStateChanged((authUser) => {
      setUser(authUser)
    })

    return () => {
      unsubscribe?.()
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true)
    setError(null)
    try {
      await signIn(email, password)
      const currentUser = await getCurrentUser()
      setUser(currentUser)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  const register = useCallback(
    async (email: string, password: string, fullName: string) => {
      setIsLoading(true)
      setError(null)
      try {
        await signUp(email, password, fullName)
        // User needs to verify email before login
        setError(
          'Check your email to confirm your account before logging in'
        )
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Registration failed'
        setError(message)
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  const logout = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      await signOut()
      setUser(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Logout failed'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    user,
    isLoading,
    error,
    login,
    register,
    logout,
    clearError,
  }
}
