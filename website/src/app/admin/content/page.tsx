'use client'

import { useEffect, useRef, useState } from 'react'
import { Save, Megaphone, ImageIcon, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import ImageUploader from '@/components/admin/ImageUploader'
import { DEFAULT_SETTINGS } from '@/lib/siteSettings'

const TEXT_KEYS = [
  'hero_tag', 'hero_title', 'hero_subtitle', 'hero_cta', 'hero_href', 'hero_image',
  'flash_title', 'flash_subtitle',
  'bottom_title', 'bottom_subtitle', 'bottom_cta',
]

export default function AdminContentPage() {
  const [settings, setSettings] = useState<Record<string, string>>({ ...DEFAULT_SETTINGS })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const pendingDeletes = useRef<string[]>([])

  useEffect(() => {
    createClient()
      .from('site_settings')
      .select('key, value')
      .then(({ data }) => {
        setSettings(prev => {
          const next = { ...prev }
          ;(data ?? []).forEach(row => {
            if (row.key && row.value != null) next[row.key] = row.value
          })
          return next
        })
        setLoading(false)
      })
  }, [])

  const set = (key: string, value: string) => setSettings(s => ({ ...s, [key]: value }))

  const handleHeroImage = (images: string[]) => {
    const next = images[0] ?? ''
    if (settings.hero_image && settings.hero_image !== next) {
      pendingDeletes.current.push(settings.hero_image)
    }
    set('hero_image', next)
  }

  const handleSave = async () => {
    setSaving(true)
    const supabase = createClient()
    const rows = TEXT_KEYS.map(key => ({ key, value: settings[key] ?? '', updated_at: new Date().toISOString() }))
    const { error } = await supabase.from('site_settings').upsert(rows, { onConflict: 'key' })
    setSaving(false)
    if (error) {
      toast.error(error.message)
      return
    }
    const toDelete = Array.from(new Set(pendingDeletes.current)).filter(url => url && url !== settings.hero_image)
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
    toast.success('Konten beranda tersimpan!')
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-10 pb-16">
        <div className="card p-8 animate-pulse space-y-4">
          <div className="h-5 bg-surface-border rounded w-1/3" />
          <div className="h-40 bg-surface-border rounded" />
          <div className="h-10 bg-surface-border rounded" />
        </div>
      </div>
    )
  }

  const input = 'input'
  const label = 'block text-sm text-gray-600 mb-1.5'

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      <AdminPageHeader
        title="Konten Beranda"
        description="Atur banner dan teks yang tampil di website & aplikasi"
        action={
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        }
      />

      <div className="space-y-5">
        <section className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-brand" />
            <h2 className="font-bold text-gray-900">Banner Utama (Website)</h2>
          </div>
          <div>
            <label className={label}>Foto Banner</label>
            <ImageUploader
              images={settings.hero_image ? [settings.hero_image] : []}
              onChange={handleHeroImage}
              folder="content"
              multiple={false}
              hint="JPG/PNG/WEBP maksimal 5 MB. Disarankan gambar produk dengan latar polos/transparan."
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Label</label>
              <input value={settings.hero_tag} onChange={e => set('hero_tag', e.target.value)} className={input} placeholder="BARU" />
            </div>
            <div>
              <label className={label}>Teks Tombol</label>
              <input value={settings.hero_cta} onChange={e => set('hero_cta', e.target.value)} className={input} placeholder="Beli Sekarang" />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Judul</label>
              <input value={settings.hero_title} onChange={e => set('hero_title', e.target.value)} className={input} placeholder="iPhone 15 Pro Max" />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Subjudul</label>
              <input value={settings.hero_subtitle} onChange={e => set('hero_subtitle', e.target.value)} className={input} placeholder="Titanium. So strong. So light. So Pro." />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Link Tombol</label>
              <input value={settings.hero_href} onChange={e => set('hero_href', e.target.value)} className={input} placeholder="/products" />
            </div>
          </div>
        </section>

        <section className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand" />
            <h2 className="font-bold text-gray-900">Banner Flash Sale (Aplikasi HP)</h2>
          </div>
          <div>
            <label className={label}>Judul</label>
            <input value={settings.flash_title} onChange={e => set('flash_title', e.target.value)} className={input} placeholder="Diskon Hingga 30% Off!" />
          </div>
          <div>
            <label className={label}>Subjudul</label>
            <textarea
              value={settings.flash_subtitle}
              onChange={e => set('flash_subtitle', e.target.value)}
              rows={2}
              className="input resize-none"
              placeholder="Elektronik pilihan dengan harga terbaik..."
            />
          </div>
        </section>

        <section className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-brand" />
            <h2 className="font-bold text-gray-900">Banner Bawah (Website)</h2>
          </div>
          <div>
            <label className={label}>Judul</label>
            <input value={settings.bottom_title} onChange={e => set('bottom_title', e.target.value)} className={input} placeholder="Daftar Sekarang & Dapatkan Voucher" />
          </div>
          <div>
            <label className={label}>Subjudul</label>
            <input value={settings.bottom_subtitle} onChange={e => set('bottom_subtitle', e.target.value)} className={input} placeholder="Diskon Rp 50.000 untuk pembelian pertamamu" />
          </div>
          <div>
            <label className={label}>Teks Tombol</label>
            <input value={settings.bottom_cta} onChange={e => set('bottom_cta', e.target.value)} className={input} placeholder="Daftar Gratis" />
          </div>
        </section>

        <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
          {saving ? 'Menyimpan...' : 'Simpan Konten'}
        </button>
      </div>
    </div>
  )
}
