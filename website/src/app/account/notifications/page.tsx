'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/stores/authStore'
import { Bell, ArrowLeft } from 'lucide-react'
import type { Notification } from '@/types/database'

export default function NotificationsPage() {
  const { user } = useAuthStore()
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    const supabase = createClient()
    let cancelled = false
    const load = async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100)
      if (cancelled) return
      if (!error) setItems((data as Notification[]) ?? [])
      setLoading(false)
      // Dilihat = sudah dibaca
      if (!error) {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', user.id)
          .eq('is_read', false)
      }
    }
    load()
    const t = setInterval(load, 15000)
    return () => {
      cancelled = true
      clearInterval(t)
    }
  }, [user])

  if (!user) return null

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
      <Link
        href="/account"
        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-800 text-sm mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Akun Saya
      </Link>

      <h1 className="text-3xl font-bold text-gray-800 mb-1 flex items-center gap-2">
        <Bell className="w-7 h-7 text-brand" /> Notifikasi
      </h1>
      <p className="text-gray-500 mb-8">Update pesananmu akan muncul di sini.</p>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-surface-border rounded w-1/3 mb-3" />
              <div className="h-3 bg-surface-border rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h3 className="text-gray-800 font-semibold mb-2">Belum ada notifikasi</h3>
          <p className="text-gray-500 text-sm">
            Kalau admin memproses pesananmu, kabarnya akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map(n => (
            <div key={n.id} className="card p-5">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-brand/15 flex items-center justify-center flex-shrink-0">
                  <Bell className="w-4 h-4 text-brand" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-gray-800 font-semibold text-sm">{n.title}</h3>
                    {!n.is_read && (
                      <span className="text-[10px] font-bold text-brand bg-brand/10 rounded-full px-2 py-0.5">
                        Baru
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 text-sm mt-1">{n.message}</p>
                  <p className="text-gray-500 text-xs mt-2">
                    {new Date(n.created_at).toLocaleString('id-ID', {
                      day: 'numeric', month: 'long', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
