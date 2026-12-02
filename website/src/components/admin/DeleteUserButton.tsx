'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'

export default function DeleteUserButton({ id, name }: { id: string; name: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  const handleDelete = async () => {
    if (!window.confirm(`Hapus pengguna "${name}"? Akun dan datanya akan dihapus permanen.`)) return
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        window.alert(body.error ?? 'Gagal menghapus pengguna')
        return
      }
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={busy}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50 border border-red-200 hover:border-red-300 bg-red-50 rounded-md px-2.5 py-1.5 transition-colors"
      title="Hapus pengguna"
    >
      <Trash2 className="w-3.5 h-3.5" />
      {busy ? 'Menghapus...' : 'Hapus'}
    </button>
  )
}
