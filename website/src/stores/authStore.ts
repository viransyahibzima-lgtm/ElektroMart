'use client'

import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import type { Profile } from '@/types/database'
import { createClient } from '@/lib/supabase/client'

export type SignUpResult = 'confirmation-email' | 'session-created' | 'existing'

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
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: { full_name: normalizedName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    })
    if (error) {
      set({ isLoading: false })
      throw error
    }

    // Supabase can return a user with empty identities when the email already exists
    // (depending on project settings). Treat that as an existing account.
    if (data.user && Array.isArray((data.user as { identities?: unknown[] }).identities) && (data.user as { identities: unknown[] }).identities.length === 0) {
      set({ isLoading: false })
      return 'existing'
    }
    if (data.session) {
      set({ user: data.session.user })
      await get().fetchProfile()
      set({ isLoading: false })
      return 'session-created'
    }
    set({ isLoading: false })
    return 'confirmation-email'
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