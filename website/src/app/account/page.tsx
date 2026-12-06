'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/stores/authStore'
import { formatRupiah } from '@/lib/utils'
import { Package, Clock, CheckCircle, Truck, XCircle, MapPin, Pencil, X, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Order } from '@/types/database'

const paymentLabels: Record<string, string> = {
  shopeepay: 'ShopeePay',
  gopay: 'GoPay',
  ovo: 'OVO',
  transfer_bank: 'Transfer Bank',
  ewallet: 'E-Wallet',
  cod: 'COD',
}

const statusMap: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending:    { label: 'Menunggu',  color: 'text-yellow-600', icon: Clock },
  paid:       { label: 'Dibayar',   color: 'text-blue-600',   icon: CheckCircle },
  processing: { label: 'Diproses', color: 'text-brand',       icon: Package },
  shipped:    { label: 'Dikirim',   color: 'text-cyan-600',   icon: Truck },
  delivered:  { label: 'Diterima',  color: 'text-green-600',  icon: CheckCircle },
  cancelled:  { label: 'Dibatalkan',color: 'text-red-600',    icon: XCircle },
}

export default function AccountPage() {
  const { user, profile, fetchProfile } = useAuthStore()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [savingName, setSavingName] = useState(false)

  useEffect(() => {
    if (!user) {
      fetchProfile()
    }
  }, [user, fetchProfile])

  const handleSaveName = async () => {
    if (!nameInput.trim()) return toast.error('Nama tidak boleh kosong')
    setSavingName(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: nameInput.trim(), updated_at: new Date().toISOString() })
      .eq('id', user!.id)
    setSavingName(false)
    if (error) {
      toast.error('Gagal menyimpan nama')
      return
    }
    toast.success('Nama berhasil diubah')
    setEditingName(false)
    fetchProfile()
  }

  useEffect(() => {
    if (!user) return
    const supabase = createClient()
    const load = () => {
      supabase
        .from('orders')
        .select('*, order_items(*, product:products(name, images))')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .then(({ data }) => {
          setOrders((data as Order[]) ?? [])
          setLoading(false)
        })
    }
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [user])

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-center">
        <Package className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-gray-800 mb-2">Masuk untuk melihat akun</h1>
        <p className="text-gray-500 text-sm mb-6">Silakan login untuk melihat profil dan riwayat pesanan.</p>
        <Link href="/auth/login?next=/account" className="btn-primary inline-block">Masuk</Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 pt-24 pb-16">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Akun Saya</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Profile card */}
        <div className="card p-6 h-fit">
          <div className="w-16 h-16 rounded-full bg-brand/20 flex items-center justify-center text-brand font-bold text-2xl mb-4">
            {profile?.full_name?.[0]?.toUpperCase() ?? user.email?.[0]?.toUpperCase()}
          </div>

          {editingName ? (
            <div className="w-full mb-2">
              <input
                type="text"
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                className="input text-sm mb-2"
                placeholder="Nama lengkap"
                autoFocus
                onKeyDown={e => e.key === 'Enter' && handleSaveName()}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveName}
                  disabled={savingName}
                  className="flex-1 flex items-center justify-center gap-1 btn-primary py-1.5 text-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingName ? 'Menyimpan...' : 'Simpan'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="flex-1 flex items-center justify-center gap-1 btn-outline py-1.5 text-xs"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-gray-800 font-semibold">{profile?.full_name ?? 'Pengguna'}</h2>
              <button
                type="button"
                onClick={() => { setNameInput(profile?.full_name ?? ''); setEditingName(true) }}
                className="text-gray-400 hover:text-brand transition-colors"
                title="Ubah nama"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <p className="text-gray-500 text-sm">{user.email}</p>
          {profile?.phone && <p className="text-gray-500 text-sm mt-1">{profile.phone}</p>}
          <div className="mt-4 pt-4 border-t border-surface-border">
            <p className="text-xs text-gray-600">Member sejak</p>
            <p className="text-gray-500 text-sm">
              {new Date(user.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-surface-border">
            <Link href="/account/addresses" className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand transition-colors">
              <MapPin className="w-4 h-4" /> Alamat Pengiriman
            </Link>
          </div>
        </div>

        {/* Orders */}
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">Riwayat Pesanan</h2>
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <div key={i} className="card h-24 animate-pulse" />)}
            </div>
          ) : orders.length === 0 ? (
            <div className="card p-10 text-center">
              <Package className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-500">Belum ada pesanan</p>
              <Link href="/products" className="btn-primary mt-4 inline-block text-sm">Mulai Belanja</Link>
            </div>
          ) : (
            orders.map(order => {
              const status = statusMap[order.status] ?? statusMap.pending
              const StatusIcon = status.icon
              return (
                <div key={order.id} className="card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-gray-500 text-xs">#{order.id.slice(0, 8).toUpperCase()}</p>
                      <p className="text-gray-600 text-xs">
                        {new Date(order.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                    <div className={`flex items-center gap-1.5 text-sm font-medium ${status.color}`}>
                      <StatusIcon className="w-4 h-4" />
                      {status.label}
                    </div>
                  </div>
                  <div className="space-y-1">
                    {order.order_items?.slice(0, 2).map(item => (
                      <p key={item.id} className="text-gray-500 text-sm truncate">
                        {item.product?.name} x {item.quantity}
                      </p>
                    ))}
                    {(order.order_items?.length ?? 0) > 2 && (
                      <p className="text-gray-600 text-xs">+{(order.order_items?.length ?? 0) - 2} produk lainnya</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-surface-border">
                    <p className="text-gray-500 text-xs">
                      {paymentLabels[order.payment_method ?? ''] ?? order.payment_method ?? 'Transfer Bank'}
                      {order.estimated_delivery ? ` . Estimasi ${order.estimated_delivery}` : ''}
                    </p>
                    <span className="text-brand font-semibold">{formatRupiah(order.total_amount)}</span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}