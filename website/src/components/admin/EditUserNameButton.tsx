'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil } from 'lucide-react'
import AdminModal from './AdminModal'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

interface Props {
  id: string
  currentName: string | null
}

export default function EditUserNameButton({ id, currentName }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(currentName ?? '')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!name.trim()) return toast.error('Nama tidak boleh kosong')
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: name.trim(), updated_at: new Date().toISOString() })
      .eq('id', id)
    setSaving(false)
    if (error) {
      toast.error('Gagal mengubah nama')
      return
    }
    toast.success('Nama berhasil diubah')
    setOpen(false)
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setName(currentName ?? ''); setOpen(true) }}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-dark border border-brand/30 hover:border-brand bg-brand/5 rounded-md px-2.5 py-1.5 transition-colors"
        title="Ubah nama"
      >
        <Pencil className="w-3.5 h-3.5" />
        Ubah Nama
      </button>

      <AdminModal
        open={open}
        onClose={() => !saving && setOpen(false)}
        title="Ubah Nama Pengguna"
        maxWidth="max-w-sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-outline px-4 py-2 text-sm"
              disabled={saving}
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-primary px-5 py-2 text-sm"
            >
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        <div>
          <label className="block text-sm text-gray-600 mb-1.5">Nama Lengkap</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            className="input"
            placeholder="Nama lengkap"
            autoFocus
            onKeyDown={e => e.key === 'Enter' && handleSave()}
          />
        </div>
      </AdminModal>
    </>
  )
}
