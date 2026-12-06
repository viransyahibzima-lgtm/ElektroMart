'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Category } from '@/types/database'
import toast from 'react-hot-toast'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import ImageUploader from '@/components/admin/ImageUploader'
import { slugify } from '@/lib/utils'

export default function NewProductPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '', description: '', price: '', original_price: '',
    stock: '', brand: '', category_id: '', images: [] as string[],
    is_featured: false, is_active: true,
    specifications: '',
  })

  useEffect(() => {
    createClient().from('categories').select('*').order('name').then(({ data }) => {
      if (data) setCategories(data as Category[])
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()

    let specs = {}
    try { specs = form.specifications ? JSON.parse(form.specifications) : {} } catch {}

    const payload = {
      name: form.name.trim(),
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
    }

    const slug = slugify(form.name)
    let { error } = await supabase.from('products').insert({ ...payload, slug })

    // Nama produk bisa sama -> slug unik perlu suffix.
    if (error?.code === '23505') {
      const uniqueSlug = `${slug}-${Date.now().toString(36).slice(-4)}`
      ;({ error } = await supabase.from('products').insert({ ...payload, slug: uniqueSlug }))
    }

    if (error) {
      toast.error(error.message)
    } else {
      toast.success('Produk berhasil ditambahkan!')
      router.push('/admin/products')
    }
    setLoading(false)
  }

  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      <div className="mb-6">
        <Link href="/admin/products" className="flex items-center gap-2 text-gray-500 hover:text-brand mb-4 transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Link>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-gray-900">Tambah Produk Baru</h1>
          <span className="badge bg-brand/10 text-brand border border-brand/20">ADMIN</span>
        </div>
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
            <ImageUploader images={form.images} onChange={images => setForm(f => ({ ...f, images }))} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm text-gray-600 mb-1.5">Spesifikasi (JSON)</label>
            <textarea value={form.specifications} onChange={e => set('specifications', e.target.value)} rows={4} className="input resize-none font-mono text-xs" placeholder='{"display":"6.8 inch","ram":"12GB","storage":"256GB"}' />
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Menyimpan...' : 'Simpan Produk'}
        </button>
      </form>
    </div>
  )
}
