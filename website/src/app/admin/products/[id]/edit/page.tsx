'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import ImageUploader from '@/components/admin/ImageUploader'
import type { Category, Product } from '@/types/database'

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [form, setForm] = useState({
    name: '', description: '', price: '', original_price: '',
    stock: '', brand: '', category_id: '', images: [] as string[],
    is_featured: false, is_active: true,
    specifications: '',
  })
  const pendingDeletes = useRef<string[]>([])
  // Gambar yang di-upload selama sesi edit tapi belum disimpan (untuk cleanup saat cancel)
  const uploadedThisSession = useRef<string[]>([])
  const originalImages = useRef<string[]>([])

  useEffect(() => {
    const supabase = createClient()

    Promise.all([
      supabase.from('products').select('*').eq('id', id).single(),
      supabase.from('categories').select('*').order('name'),
    ]).then(([{ data: product }, { data: cats }]) => {
      if (cats) setCategories(cats as Category[])
      if (!product) {
        setNotFound(true)
        setLoading(false)
        return
      }

      const p = product as Product
      setForm({
        name: p.name,
        description: p.description ?? '',
        price: String(p.price),
        original_price: p.original_price ? String(p.original_price) : '',
        stock: String(p.stock),
        brand: p.brand ?? '',
        category_id: p.category_id ?? '',
        images: p.images ?? [],
        is_featured: p.is_featured,
        is_active: p.is_active,
        specifications: p.specifications ? JSON.stringify(p.specifications, null, 2) : '',
      })
      originalImages.current = p.images ?? []
      uploadedThisSession.current = []
      setLoading(false)
    })
  }, [id])

  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }))

  // Bersihkan gambar yang di-upload tapi tidak pernah disimpan saat user pergi tanpa save
  useEffect(() => {
    return () => {
      const toCleanup = uploadedThisSession.current
      if (toCleanup.length === 0) return
      toCleanup.forEach(url => {
        fetch('/api/admin/delete-media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        }).catch(() => null)
      })
    }
  }, [])

  const handleImagesChange = (next: string[]) => {
    const removed = form.images.filter(url => !next.includes(url))
    pendingDeletes.current.push(...removed)
    // Gambar yang baru di-upload dalam sesi ini = ada di next tapi tidak di original
    uploadedThisSession.current = next.filter(url => !originalImages.current.includes(url))
    // Gambar baru yang langsung dihapus sebelum disimpan → hapus dari storage sekarang
    const removedNew = removed.filter(url => !originalImages.current.includes(url))
    if (removedNew.length > 0) {
      removedNew.forEach(url => {
        fetch('/api/admin/delete-media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        }).catch(() => null)
      })
    }
    setForm(f => ({ ...f, images: next }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const supabase = createClient()

    let specs: Record<string, string> = {}
    try {
      specs = form.specifications ? JSON.parse(form.specifications) : {}
    } catch {
      toast.error('Format spesifikasi JSON tidak valid')
      setSaving(false)
      return
    }

    const { error } = await supabase
      .from('products')
      .update({
        name: form.name,
        description: form.description,
        price: parseFloat(form.price),
        original_price: form.original_price ? parseFloat(form.original_price) : null,
        stock: parseInt(form.stock),
        brand: form.brand,
        category_id: form.category_id || null,
        images: form.images,
        is_featured: form.is_featured,
        is_active: form.is_active,
        specifications: specs,
      })
      .eq('id', id)

    setSaving(false)
    if (error) {
      toast.error(error.message)
      return
    }
    const toDelete = Array.from(new Set(pendingDeletes.current)).filter(
      url => !form.images.includes(url)
    )
    pendingDeletes.current = []
    await Promise.all(
      toDelete.map(url =>
        fetch('/api/admin/delete-media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        }).catch(() => null)
      )
    )
    toast.success('Produk berhasil diperbarui!')
    uploadedThisSession.current = [] // sudah disimpan, tidak perlu cleanup
    router.push('/admin/products')
    router.refresh()
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-10 pb-16">
        <div className="card p-8 animate-pulse">
          <div className="h-5 bg-surface-border rounded w-1/3 mb-6" />
          <div className="h-10 bg-surface-border rounded mb-4" />
          <div className="h-10 bg-surface-border rounded mb-4" />
          <div className="h-10 bg-surface-border rounded" />
        </div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-10 pb-16 text-center">
        <h1 className="text-xl font-bold text-gray-900 mb-2">Produk tidak ditemukan</h1>
        <Link href="/admin/products" className="text-brand text-sm font-semibold">
          Kembali ke daftar produk
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-2 text-gray-500 hover:text-brand text-sm mb-4 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>
      <div className="flex items-center gap-2 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Ubah Produk</h1>
        <span className="badge bg-brand/10 text-brand border border-brand/20">ADMIN</span>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm text-gray-600 mb-1.5">Nama Produk *</label>
            <input required value={form.name} onChange={e => set('name', e.target.value)} className="input" placeholder="Samsung Galaxy S24 Ultra" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1.5">Harga (Rp) *</label>
            <input required type="number" value={form.price} onChange={e => set('price', e.target.value)} className="input" placeholder="19999000" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1.5">Harga Asli (Rp)</label>
            <input type="number" value={form.original_price} onChange={e => set('original_price', e.target.value)} className="input" placeholder="22999000" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1.5">Stok *</label>
            <input required type="number" value={form.stock} onChange={e => set('stock', e.target.value)} className="input" placeholder="50" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1.5">Brand</label>
            <input value={form.brand} onChange={e => set('brand', e.target.value)} className="input" placeholder="Samsung" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1.5">Kategori</label>
            <select value={form.category_id} onChange={e => set('category_id', e.target.value)} className="input">
              <option value="">-- Pilih Kategori --</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" checked={form.is_featured} onChange={e => set('is_featured', e.target.checked)} className="accent-brand" />
              Produk Unggulan
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" checked={form.is_active} onChange={e => set('is_active', e.target.checked)} className="accent-brand" />
              Aktif
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm text-gray-600 mb-1.5">Deskripsi</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={3} className="input resize-none" placeholder="Deskripsi produk..." />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm text-gray-600 mb-1.5">Foto Produk</label>
            <ImageUploader images={form.images} onChange={handleImagesChange} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm text-gray-600 mb-1.5">Spesifikasi (JSON)</label>
            <textarea value={form.specifications} onChange={e => set('specifications', e.target.value)} rows={4} className="input resize-none font-mono text-xs" placeholder='{"display":"6.8 inch","ram":"12GB"}' />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>
    </div>
  )
}
