'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function DeleteOrderButton({ id, label }: { id: string; label: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  const handleDelete = async () => {
    if (!window.confirm(`Hapus pesanan ${label}? Pesanan beserta itemnya akan dihapus permanen.`)) return
    setBusy(true)
    const supabase = createClient()
    const { error } = await supabase.from('orders').delete().eq('id', id)
    setBusy(false)

    if (error) {
      toast.error('Gagal menghapus pesanan')
      return
    }
    toast.success('Pesanan dihapus')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={busy}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50 border border-red-200 hover:border-red-300 bg-red-50 rounded-md px-2.5 py-1.5 transition-colors"
      title="Hapus pesanan"
    >
      <Trash2 className="w-3.5 h-3.5" />
      {busy ? 'Menghapus...' : 'Hapus'}
    </button>
  )
}
