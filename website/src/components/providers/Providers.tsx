'use client'

import { ThemeProvider } from 'next-themes'
import { Toaster } from 'react-hot-toast'
import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/stores/authStore'
import { useCartStore } from '@/stores/cartStore'

export default function Providers({ children }: { children: React.ReactNode }) {
  const { setUser, fetchProfile } = useAuthStore()
  const { loadCart, mergeGuestCart } = useCartStore()

  useEffect(() => {
    const supabase = createClient()

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user)
        fetchProfile()
        loadCart(session.user.id)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          setUser(session.user)
          await fetchProfile()
          await mergeGuestCart(session.user.id)
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          // Hanya perbarui user tanpa merge ulang — merge sudah dilakukan saat SIGNED_IN
          setUser(session.user)
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [setUser, fetchProfile, loadCart, mergeGuestCart])

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#ffffff',
            color: '#111827',
            border: '1px solid #e5e7eb',
          },
          success: { iconTheme: { primary: '#ee4d2d', secondary: '#fff' } },
        }}
      />
    </ThemeProvider>
  )
}
