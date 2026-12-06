'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { ShieldCheck, Store, Pencil, X, Check, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

const links = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/products', label: 'Produk' },
  { href: '/admin/content', label: 'Konten' },
  { href: '/admin/orders', label: 'Pesanan' },
  { href: '/admin/users', label: 'Pengguna' },
]

export default function AdminNavbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [adminName, setAdminName] = useState<string>('')
  const [adminId, setAdminId] = useState<string>('')
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      setAdminId(user.id)
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single()
      setAdminName(data?.full_name ?? user.email ?? 'Admin')
    })
  }, [])

  const handleSaveName = async () => {
    if (!nameInput.trim()) return toast.error('Nama tidak boleh kosong')
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: nameInput.trim(), updated_at: new Date().toISOString() })
      .eq('id', adminId)
    setSaving(false)
    if (error) {
      toast.error('Gagal menyimpan nama')
      return
    }
    setAdminName(nameInput.trim())
    setEditingName(false)
    toast.success('Nama berhasil diubah')
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <div className="bg-brand text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Top bar — nama admin + tombol ubah */}
        <div className="flex items-center justify-between gap-4 py-2 border-b border-white/15">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            {editingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleSaveName(); if (e.key === 'Escape') setEditingName(false) }}
                  className="bg-white/20 text-white placeholder:text-white/50 text-sm font-semibold px-2 py-0.5 rounded border border-white/40 focus:outline-none focus:border-white w-40"
                  placeholder="Nama admin"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  disabled={saving}
                  className="p-1 hover:bg-white/20 rounded transition-colors"
                  title="Simpan"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="p-1 hover:bg-white/20 rounded transition-colors"
                  title="Batal"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-semibold truncate">{adminName}</span>
                <span className="text-[10px] font-bold tracking-widest bg-white/20 rounded px-1.5 py-0.5 flex-shrink-0">
                  ADMIN
                </span>
                <button
                  type="button"
                  onClick={() => { setNameInput(adminName); setEditingName(true) }}
                  className="p-1 hover:bg-white/20 rounded transition-colors flex-shrink-0"
                  title="Ubah nama"
                >
                  <Pencil className="w-3 h-3 text-white/70 hover:text-white" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs text-white/80 hover:text-white transition-colors"
            >
              <Store className="w-3.5 h-3.5" /> Lihat Toko
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-1.5 text-xs text-white/80 hover:text-white transition-colors"
              title="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" /> Keluar
            </button>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-1 overflow-x-auto">
          {links.map(link => {
            const active = link.href === '/admin' ? pathname === '/admin' : pathname.startsWith(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'px-3 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
                  active
                    ? 'border-white text-white'
                    : 'border-transparent text-white/70 hover:text-white'
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
