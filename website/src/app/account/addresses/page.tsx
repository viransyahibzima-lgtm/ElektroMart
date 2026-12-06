'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuthStore } from '@/stores/authStore'
import { ArrowLeft, MapPin, Plus, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import { PROVINCES } from '@/lib/shipping'
import type { UserAddress } from '@/types/database'

const LABELS = ['Rumah', 'Kantor', 'Lainnya']

const emptyForm = {
  label: 'Rumah',
  recipient_name: '',
  phone: '',
  address: '',
  city: '',
  province: 'Jawa Timur',
  postal_code: '',
  is_default: false,
}

export default function AccountAddressesPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [addresses, setAddresses] = useState<UserAddress[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<UserAddress | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<UserAddress | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadAddresses = useCallback(async () => {
    if (!user) return
    const supabase = createClient()
    const { data } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })

    setAddresses((data ?? []) as UserAddress[])
    setLoading(false)
  }, [user])

  useEffect(() => {
    loadAddresses()
  }, [loadAddresses])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEdit = (address: UserAddress) => {
    setEditing(address)
    setForm({
      label: address.label ?? 'Rumah',
      recipient_name: address.recipient_name,
      phone: address.phone,
      address: address.address,
      city: address.city,
      province: address.province ?? 'Jawa Timur',
      postal_code: address.postal_code ?? '',
      is_default: address.is_default,
    })
    setModalOpen(true)
  }

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm(f => ({ ...f, [key]: value }))

  const handleSave = async () => {
    if (!user) return
    if (!form.recipient_name || !form.phone || !form.address || !form.city) {
      return toast.error('Nama penerima, telepon, alamat, dan kota wajib diisi')
    }

    setSaving(true)
    const supabase = createClient()
    const payload = {
      user_id: user.id,
      label: form.label || null,
      recipient_name: form.recipient_name,
      phone: form.phone,
      address: form.address,
      city: form.city,
      province: form.province,
      postal_code: form.postal_code || null,
      is_default: form.is_default,
    }

    const save = async (data: Record<string, unknown>) =>
      editing
        ? supabase.from('user_addresses').update(data).eq('id', editing.id)
        : supabase.from('user_addresses').insert(data)

    let res = await save(payload)
    // Kolom province baru ada setelah migration 007 dijalankan
    if (res.error && (res.error.code === 'PGRST204' || res.error.code === '42703')) {
      const { province: _province, ...legacy } = payload
      res = await save(legacy)
    }

    setSaving(false)
    if (res.error) {
      toast.error('Gagal menyimpan alamat')
      return
    }
    toast.success(editing ? 'Alamat diperbarui' : 'Alamat ditambahkan')
    setModalOpen(false)
    loadAddresses()
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const supabase = createClient()
    const { error } = await supabase.from('user_addresses').delete().eq('id', deleteTarget.id)
    setDeleting(false)
    if (error) {
      toast.error('Gagal menghapus alamat')
      return
    }
    toast.success('Alamat dihapus')
    setDeleteTarget(null)
    loadAddresses()
  }

  const handleSetDefault = async (address: UserAddress) => {
    const supabase = createClient()
    // Reset semua dulu, lalu set satu yang dipilih agar tidak ada dua alamat utama
    await supabase
      .from('user_addresses')
      .update({ is_default: false })
      .eq('user_id', user!.id)
    const { error } = await supabase
      .from('user_addresses')
      .update({ is_default: true })
      .eq('id', address.id)
    if (error) {
      toast.error('Gagal menjadikan alamat utama')
      return
    }
    toast.success('Alamat utama diperbarui')
    loadAddresses()
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-center">
        <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-gray-900 mb-2">Masuk untuk mengelola alamat</h1>
        <p className="text-gray-500 text-sm mb-6">Alamat pengiriman tersimpan khusus untuk akunmu.</p>
        <Link href="/auth/login?next=/account/addresses" className="btn-primary inline-block">
          Masuk
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
      <Link
        href="/account"
        className="inline-flex items-center gap-2 text-gray-500 hover:text-brand text-sm mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Akun
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Alamat Tersimpan</h1>
          <p className="text-gray-500 text-sm mt-1">Kelola alamat pengiriman kamu</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-primary flex items-center gap-2 px-4 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" /> Tambah Alamat
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-surface-border rounded w-1/4 mb-3" />
              <div className="h-3 bg-surface-border rounded w-2/3 mb-2" />
              <div className="h-3 bg-surface-border rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : addresses.length === 0 ? (
        <div className="card p-12 text-center">
          <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-gray-900 font-semibold mb-1">Belum ada alamat</h3>
          <p className="text-gray-500 text-sm mb-5">Tambahkan alamat agar checkout lebih cepat.</p>
          <button type="button" onClick={openCreate} className="btn-primary inline-block">
            Tambah Alamat
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {addresses.map(address => (
            <div key={address.id} className="card p-5 flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                <span className="badge bg-brand/10 text-brand text-xs">
                  {address.label ?? 'Alamat'}
                </span>
                {address.is_default && (
                  <span className="badge bg-green-100 text-green-700 text-xs">Utama</span>
                )}
              </div>
              <p className="text-gray-900 font-semibold text-sm">{address.recipient_name}</p>
              <p className="text-gray-500 text-xs mt-0.5">{address.phone}</p>
              <p className="text-gray-600 text-sm mt-2 leading-relaxed flex-1">
                {address.address}
                <br />
                {address.city}
                {address.province ? `, ${address.province}` : ''}
                {address.postal_code ? `, ${address.postal_code}` : ''}
              </p>
              <div className="flex items-center gap-3 mt-3 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => openEdit(address)}
                  className="flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-brand"
                >
                  <Pencil className="w-3.5 h-3.5" /> Ubah
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(address)}
                  className="flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
                {!address.is_default && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(address)}
                    className="ml-auto text-xs font-semibold text-brand hover:text-brand-dark"
                  >
                    Jadikan Utama
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-lg shadow-xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-surface-border">
              <h2 className="text-gray-900 font-bold">{editing ? 'Ubah Alamat' : 'Tambah Alamat'}</h2>
            </div>
            <div className="px-5 py-4 overflow-y-auto space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Label</label>
                <div className="flex gap-2">
                  {LABELS.map(label => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => set('label', label)}
                      className={`px-4 py-2 rounded-sm border text-sm font-medium transition-colors ${
                        form.label === label
                          ? 'border-brand bg-brand/5 text-brand'
                          : 'border-surface-border text-gray-600 hover:border-brand'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Nama Penerima</label>
                <input
                  value={form.recipient_name}
                  onChange={e => set('recipient_name', e.target.value)}
                  className="input"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Nomor Telepon</label>
                <input
                  value={form.phone}
                  onChange={e => set('phone', e.target.value)}
                  className="input"
                  placeholder="08123456789"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1.5">Alamat Lengkap</label>
                <textarea
                  value={form.address}
                  onChange={e => set('address', e.target.value)}
                  rows={2}
                  className="input resize-none"
                  placeholder="Jl. Contoh No. 123, RT 01/RW 02"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Kota / Kabupaten</label>
                  <input
                    value={form.city}
                    onChange={e => set('city', e.target.value)}
                    className="input"
                    placeholder="Bojonegoro"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Provinsi</label>
                  <select
                    value={form.province}
                    onChange={e => set('province', e.target.value)}
                    className="input"
                  >
                    {PROVINCES.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Kode Pos</label>
                  <input
                    value={form.postal_code}
                    onChange={e => set('postal_code', e.target.value)}
                    className="input"
                    placeholder="12345"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.is_default}
                  onChange={e => set('is_default', e.target.checked)}
                  className="accent-brand"
                />
                Jadikan alamat utama
              </label>
            </div>
            <div className="px-5 py-4 border-t border-surface-border flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-outline px-4 py-2 text-sm"
                disabled={saving}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="btn-primary px-5 py-2 text-sm"
                disabled={saving}
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Hapus Alamat"
        message={`Hapus alamat ${deleteTarget?.recipient_name ?? ''}? Tindakan ini tidak dapat dibatalkan.`}
      />
    </div>
  )
}
