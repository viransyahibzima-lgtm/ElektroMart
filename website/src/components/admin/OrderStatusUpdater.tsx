'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ORDER_STATUSES, getOrderStatusMeta } from '@/lib/order-status'
import toast from 'react-hot-toast'

interface OrderStatusUpdaterProps {
  orderId: string
  userId: string
  status: string
}

export default function OrderStatusUpdater({ orderId, userId, status }: OrderStatusUpdaterProps) {
  const router = useRouter()
  const [value, setValue] = useState(status)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (value === status) return
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase.from('orders').update({ status: value }).eq('id', orderId)
    setSaving(false)

    if (error) {
      toast.error('Gagal memperbarui status pesanan')
      return
    }
    await supabase.from('notifications').insert({
      user_id: userId,
      order_id: orderId,
      title: 'Status Pesanan Diperbarui',
      message: `Pesanan #${orderId.slice(0, 8).toUpperCase()} sekarang berstatus "${getOrderStatusMeta(value).label}".`,
    })
    toast.success('Status pesanan diperbarui')
    router.refresh()
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={value}
        onChange={e => setValue(e.target.value)}
        className="input py-1.5 text-xs w-32"
      >
        {ORDER_STATUSES.map(s => (
          <option key={s} value={s}>{getOrderStatusMeta(s).label}</option>
        ))}
      </select>
      <button
        type="button"
        onClick={handleSave}
        disabled={saving || value === status}
        className="text-xs font-semibold text-brand hover:text-brand-dark disabled:text-gray-300 whitespace-nowrap"
      >
        {saving ? 'Menyimpan...' : 'Simpan'}
      </button>
    </div>
  )
}
