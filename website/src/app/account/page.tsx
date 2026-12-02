'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/stores/authStore'
import { formatRupiah } from '@/lib/utils'
import { Package, Clock, CheckCircle, Truck, XCircle, MapPin } from 'lucide-react'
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
  pending:    { label: 'Menunggu',  color: 'text-yellow-400', icon: Clock },
  paid:       { label: 'Dibayar',   color: 'text-blue-400',   icon: CheckCircle },
  processing: { label: 'Diproses', color: 'text-brand',       icon: Package },
  shipped:    { label: 'Dikirim',   color: 'text-cyan-400',   icon: Truck },
  delivered:  { label: 'Diterima',  color: 'text-green-400',  icon: CheckCircle },
  cancelled:  { label: 'Dibatalkan',color: 'text-red-400',    icon: XCircle },
}

export default function AccountPage() {
  const { user, profile } = useAuthStore()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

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

  if (!user) return null

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Akun Saya</h1>
          <p className="text-gray-400">{profile?.full_name ?? user.email}</p>
        </div>
        <Link
          href="/account/addresses"
          className="flex items-center gap-2 text-brand hover:text-brand-light text-sm font-semibold whitespace-nowrap"
        >
          <MapPin className="w-4 h-4" /> Alamat Saya
        </Link>
      </div>

      <h2 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
        <Package className="w-5 h-5 text-brand" />
        Pesanan Saya ({orders.length})
      </h2>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-surface-border rounded w-1/3 mb-3" />
              <div className="h-3 bg-surface-border rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center">
          <Package className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h3 className="text-white font-semibold mb-2">Belum ada pesanan</h3>
          <p className="text-gray-400 text-sm mb-4">Kamu belum pernah melakukan pembelian</p>
          <a href="/products" className="btn-primary inline-block">Mulai Belanja</a>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => {
            const status = statusMap[order.status]
            const StatusIcon = status?.icon ?? Clock
            return (
              <div key={order.id} className="card p-5">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="text-white font-semibold text-sm">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-gray-400 text-xs mt-0.5">
                      {new Date(order.created_at).toLocaleDateString('id-ID', {
                        year: 'numeric', month: 'long', day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className={`flex items-center gap-1.5 text-sm font-medium ${status?.color}`}>
                    <StatusIcon className="w-4 h-4" />
                    {status?.label ?? order.status}
                  </div>
                </div>
                <div className="border-t border-surface-border pt-3 flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-xs">Tujuan: {order.shipping_city}</p>
                    <p className="text-gray-400 text-xs">
                      Pembayaran: {order.payment_method ? paymentLabels[order.payment_method] ?? order.payment_method : '-'}
                    </p>
                    {order.estimated_delivery && (
                      <p className="text-brand text-xs font-medium">Estimasi tiba: {order.estimated_delivery}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Total Pembayaran</p>
                    <p className="text-white font-bold">{formatRupiah(order.total_amount)}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
