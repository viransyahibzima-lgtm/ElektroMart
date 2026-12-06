import React, { createContext, useContext, useEffect, useState } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/database'

export type SignUpResult = 'confirmation-email' | 'session-created' | 'existing' | 'account-created'

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string) => Promise<SignUpResult>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) await fetchProfile(session.user.id)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        setLoading(true)
        void fetchProfile(session.user.id)
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId: string) => {
    try {
      const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
      setProfile(data)
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (error) throw error
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    const normalizedEmail = email.trim().toLowerCase()
    const normalizedName = fullName.trim()

    const apiBase = (((process.env as Record<string, string | undefined>).EXPO_PUBLIC_API_URL) || '').replace(/\/$/, '')
    if (apiBase) {
      try {
        const res = await fetch(`${apiBase}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: normalizedEmail, password, fullName: normalizedName }),
        })
        const payload = await res.json().catch(() => ({} as any))
        if (!res.ok) throw Object.assign(new Error(payload?.error || 'Gagal membuat akun'), { code: payload?.code, status: res.status })
        const status = payload?.status as SignUpResult | undefined
        if (status === 'session-created') {
          const { error: loginError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
          if (!loginError) return 'session-created'
          return 'account-created'
        }
        if (status === 'confirmation-email' || status === 'existing' || status === 'account-created') return status
        return 'account-created'
      } catch (err) {
        // Fallback ke signup langsung Supabase jika API web tidak bisa dihubungi.
        const msg = err instanceof Error ? err.message.toLowerCase() : ''
        if (!(msg.includes('network') || msg.includes('failed to fetch'))) throw err
      }
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: { data: { full_name: normalizedName } },
    })
    if (error) throw error

    if (data.user && Array.isArray((data.user as { identities?: unknown[] }).identities) && (data.user as { identities: unknown[] }).identities.length === 0) {
      return 'existing'
    }
    if (data.session) return 'session-created'
    return 'confirmation-email'
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setSession(null)
    setProfile(null)
  }

  const refreshProfile = async () => {
    const { data: { user: currentUser } } = await supabase.auth.getUser()
    if (currentUser) await fetchProfile(currentUser.id)
  }

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signIn, signUp, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)