'use client'

import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import type { Profile } from '@/types/database'
import { createClient } from '@/lib/supabase/client'

export type SignUpResult = 'confirmation-email' | 'session-created' | 'existing' | 'account-created'

interface AuthStore {
  user: User | null
  profile: Profile | null
  isLoading: boolean
  setUser: (user: User | null) => void
  setProfile: (profile: Profile | null) => void
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string) => Promise<SignUpResult>
  signOut: () => Promise<void>
  fetchProfile: () => Promise<void>
}

export const useAuthStore = create<AuthStore>()((set, get) => ({
  user: null,
  profile: null,
  isLoading: false,

  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),

  signIn: async (email, password) => {
    set({ isLoading: true })
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (error) {
      set({ isLoading: false })
      throw error
    }
    await get().fetchProfile()
    set({ isLoading: false })
  },

  signUp: async (email, password, fullName) => {
    set({ isLoading: true })
    const supabase = createClient()
    const normalizedEmail = email.trim().toLowerCase()
    const normalizedName = fullName.trim()
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password, fullName: normalizedName }),
      })
      const payload = await res.json().catch(() => ({} as any))

      if (!res.ok) {
        throw Object.assign(new Error(payload?.error || 'Gagal membuat akun'), { code: payload?.code, status: res.status })
      }

      const status = payload?.status as SignUpResult | undefined
      if (status === 'session-created') {
        // Fallback server create-user tidak membuat session browser; coba login otomatis.
        const { error: loginError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
        if (!loginError) {
          await get().fetchProfile()
          set({ isLoading: false })
          return 'session-created'
        }
        set({ isLoading: false })
        return 'account-created'
      }

      if (status === 'confirmation-email' || status === 'existing' || status === 'account-created') {
        set({ isLoading: false })
        return status
      }

      set({ isLoading: false })
      return 'account-created'
    } catch (err) {
      set({ isLoading: false })
      throw err
    }
  },

  signOut: async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    set({ user: null, profile: null })
  },

  fetchProfile: async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      set({ user: null, profile: null })
      return
    }

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    set({ user, profile: data as Profile })
  },
}))