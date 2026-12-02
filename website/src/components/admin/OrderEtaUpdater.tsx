'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { CalendarClock } from 'lucide-react'
import toast from 'react-hot-toast'

function addDays(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

const PRESETS = [
  { label: 'Besok', value: () => addDays(1) },
  { label: '2 hari', value: () => addDays(2) },
  { label: '3 hari', value: () => addDays(3) },
  { label: '1 minggu', value: () => addDays(7) },
]

interface OrderEtaUpdaterProps {
  orderId: string
  userId: string
  current: string | null
}

export default function OrderEtaUpdater({ orderId, userId, current }: OrderEtaUpdaterProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(current ?? '')
  const [saving, setSaving] = useState(false)

  const save = async (eta: string | null) => {
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase.from('orders').update({ estimated_delivery: eta }).eq('id', orderId)
    setSaving(false)

    if (error) {
      if (error.message.includes('estimated_delivery') || error.code === 'PGRST204') {
        toast.error('Kolom estimasi belum ada — jalankan migration 005 di Supabase SQL Editor')
      } else {
        toast.error('Gagal menyimpan estimasi')
      }
      return
    }
    await supabase.from('notifications').insert({
      user_id: userId,
      order_id: orderId,
      title: 'Estimasi Pengiriman',
      message: eta
        ? `Estimasi tiba pesanan #${orderId.slice(0, 8).toUpperCase()}: ${eta}.`
        : `Estimasi tiba pesanan #${orderId.slice(0, 8).toUpperCase()} telah dihapus.`,
    })
    toast.success(eta ? 'Estimasi pengiriman disimpan' : 'Estimasi dihapus')
    setOpen(false)
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setValue(current ?? ''); setOpen(true) }}
        className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
          current ? 'text-gray-700 hover:text-brand' : 'text-brand hover:text-brand-dark'
        }`}
        title="Atur estimasi tiba"
      >
        <CalendarClock className="w-3.5 h-3.5" />
        {current ?? 'Atur'}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => { if (!saving) setOpen(false) }}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-5" onClick={e => e.stopPropagation()}>
            <h3 className="text-gray-900 font-bold text-base">Estimasi Pengiriman</h3>
            <p className="text-gray-400 text-xs mt-0.5">#{orderId.slice(0, 8).toUpperCase()}</p>

            <label className="block text-xs font-semibold text-gray-600 mt-4 mb-1">Estimasi tiba</label>
            <input
              value={value}
              onChange={e => setValue(e.target.value)}
              className="input w-full"
              placeholder="mis. 5 Des 2026 atau 2-3 hari"
              autoFocus
            />

            <div className="flex flex-wrap gap-2 mt-3">
              {PRESETS.map(p => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setValue(p.value())}
                  className="text-xs font-medium text-gray-600 border border-gray-200 hover:border-brand hover:text-brand rounded-full px-3 py-1 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between mt-5">
              <button
                type="button"
                onClick={() => save(null)}
                disabled={saving || !current}
                className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:text-gray-300"
              >
                Hapus estimasi
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={saving}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-700 px-3 py-2"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => save(value.trim() || null)}
                  disabled={saving || !value.trim()}
                  className="btn-primary text-xs px-4 py-2 disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
