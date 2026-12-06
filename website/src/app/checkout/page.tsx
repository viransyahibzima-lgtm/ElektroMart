'use client'

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useCartStore } from '@/stores/cartStore'
import { useAuthStore } from '@/stores/authStore'
import { formatRupiah } from '@/lib/utils'
import { PROVINCES, estimateDelivery, shippingCost } from '@/lib/shipping'
import { mediaSrc } from '@/lib/media'
import { CheckCircle, Check, MapPin, Plus, Truck, MessageSquare, CreditCard, ChevronRight, X, ShoppingCart } from 'lucide-react'
import toast from 'react-hot-toast'
import type { UserAddress } from '@/types/database'

const PAYMENT_METHODS = [
  { id: 'shopeepay', label: 'ShopeePay', desc: 'Bayar dengan saldo ShopeePay', icon: '??' },
  { id: 'gopay', label: 'GoPay', desc: 'Bayar dengan saldo GoPay', icon: '??' },
  { id: 'ovo', label: 'OVO', desc: 'Bayar dengan saldo OVO', icon: '??' },
  { id: 'transfer_bank', label: 'Transfer Bank', desc: 'BCA / BNI / Mandiri / BRI', icon: '??' },
  { id: 'cod', label: 'Bayar di Tempat (COD)', desc: 'Bayar saat barang diterima', icon: '??' },
]

const LABELS = ['Rumah', 'Kantor', 'Lainnya']

const emptyAddress = {
  label: 'Rumah',
  recipient_name: '',
  phone: '',
  address: '',
  city: '',
  province: 'Jawa Timur',
  postal_code: '',
  is_default: false,
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutContent />
    </Suspense>
  )
}

function CheckoutContent() {
  const router = useRouter()
  const { items, removeItem } = useCartStore()
  const { user } = useAuthStore()
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const searchParams = useSearchParams()
  const buyNowId = searchParams.get('buyNow')
  const rawBuyNowQty = Number(searchParams.get('qty') || '1')
  const buyNowQty = Number.isFinite(rawBuyNowQty) && rawBuyNowQty > 0 ? Math.floor(rawBuyNowQty) : 1
  const [buyNowProduct, setBuyNowProduct] = useState<import('@/types/database').Product | null>(null)
  const [buyNowLoading, setBuyNowLoading] = useState(!!buyNowId)

  const [addresses, setAddresses] = useState<UserAddress[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerMode, setPickerMode] = useState<'list' | 'form'>('list')
  const [addrForm, setAddrForm] = useState(emptyAddress)
  const [savingAddress, setSavingAddress] = useState(false)

  const [payment, setPayment] = useState('shopeepay')
  const [pendingPayment, setPendingPayment] = useState('shopeepay')
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [notes, setNotes] = useState('')

  // Seleksi awal bisa diteruskan dari halaman keranjang lewat ?selected=id1,id2
  const preSelectedParam = searchParams.get('selected')
  const [unselected, setUnselected] = useState<string[] | null>(null)

  useEffect(() => {
    if (!buyNowId) return
    let cancelled = false
    ;(async () => {
      setBuyNowLoading(true)
      const supabase = createClient()
      const { data } = await supabase.from('products').select('*').eq('id', buyNowId).eq('is_active', true).maybeSingle()
      if (!cancelled) {
        setBuyNowProduct((data as import('@/types/database').Product | null) ?? null)
        setBuyNowLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [buyNowId])

  const effectiveUnselected = useMemo(() =>
    (unselected ?? (
      preSelectedParam != null
        ? items.filter(i => !preSelectedParam.split(',').includes(i.product_id)).map(i => i.product_id)
        : []
    )).filter(id => items.some(i => i.product_id === id)),
  [unselected, preSelectedParam, items])

  const cartSelectedItems = items.filter(i => !effectiveUnselected.includes(i.product_id))
  const selectedItems = buyNowId
    ? (buyNowProduct && buyNowProduct.stock > 0 ? [{
        id: `buy-now-${buyNowProduct.id}`,
        user_id: user?.id ?? '',
        product_id: buyNowProduct.id,
        quantity: Math.min(Math.max(1, buyNowQty), buyNowProduct.stock),
        created_at: '',
        updated_at: '',
        product: buyNowProduct,
      }] : [])
    : cartSelectedItems
  const allSelected = effectiveUnselected.length === 0
  const total = selectedItems.reduce((s, i) => s + i.product.price * i.quantity, 0)
  const shipping = shippingCost(total)
  const selectedAddress = addresses.find(a => a.id === selectedId) ?? null
  const eta = selectedAddress ? estimateDelivery(selectedAddress.province, selectedAddress.city) : '2 - 3 hari'
  const paymentMeta = PAYMENT_METHODS.find(m => m.id === payment) ?? PAYMENT_METHODS[0]

  const loadAddresses = useCallback(async () => {
    if (!user) return
    const supabase = createClient()
    const { data } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
    const list = (data ?? []) as UserAddress[]
    setAddresses(list)
    setSelectedId(prev =>
      prev && list.some(a => a.id === prev) ? prev : list.find(a => a.is_default)?.id ?? list[0]?.id ?? null
    )
  }, [user])

  useEffect(() => {
    loadAddresses()
  }, [loadAddresses])

  const openPicker = () => {
    if (!user) {
      toast.error('Masuk dulu untuk mengatur alamat')
      router.push('/auth/login')
      return
    }
    if (addresses.length === 0) {
      setAddrForm(emptyAddress)
      setPickerMode('form')
    } else {
      setPickerMode('list')
    }
    setPickerOpen(true)
  }

  const setAddr = <K extends keyof typeof addrForm>(key: K, value: (typeof addrForm)[K]) =>
    setAddrForm(f => ({ ...f, [key]: value }))

  const saveAddress = async () => {
    if (!user) return
    if (!addrForm.recipient_name || !addrForm.phone || !addrForm.address || !addrForm.city) {
      return toast.error('Nama penerima, telepon, alamat, dan kota wajib diisi')
    }
    setSavingAddress(true)
    const supabase = createClient()
    const payload = {
      user_id: user.id,
      label: addrForm.label || null,
      recipient_name: addrForm.recipient_name,
      phone: addrForm.phone,
      address: addrForm.address,
      city: addrForm.city,
      province: addrForm.province,
      postal_code: addrForm.postal_code || null,
      is_default: addrForm.is_default,
    }

    let res = await supabase.from('user_addresses').insert(payload).select().single()
    // Kolom province baru ada setelah migration 007 dijalankan
    if (res.error && (res.error.code === 'PGRST204' || res.error.code === '42703')) {
      const { province: _province, ...legacy } = payload
      res = await supabase.from('user_addresses').insert(legacy).select().single()
    }
    setSavingAddress(false)

    if (res.error || !res.data) {
      toast.error('Gagal menyimpan alamat')
      return
    }
    toast.success('Alamat ditambahkan')
    const created = res.data as UserAddress
    await loadAddresses()
    setSelectedId(created.id)
    setPickerOpen(false)
  }

  const toggleItem = (productId: string) => {
    if (buyNowId) return
    setUnselected(effectiveUnselected.includes(productId) ? effectiveUnselected.filter(id => id !== productId) : [...effectiveUnselected, productId])
  }
  const toggleAll = () => {
    if (buyNowId) return
    setUnselected(allSelected ? items.map(i => i.product_id) : [])
  }

  const handleOrder = async () => {
    if (selectedItems.length === 0) {
      toast.error('Centang minimal satu produk yang mau dibeli')
      return
    }
    if (!user) {
      toast.error('Masuk dulu untuk membuat pesanan')
      router.push('/auth/login?next=/checkout')
      return
    }
    if (!selectedAddress) {
      toast.error('Tambahkan alamat pengiriman dulu')
      openPicker()
      return
    }

    setSubmitting(true)
    const supabase = createClient()
    try {
      // Pembuatan pesanan dilakukan di server (RPC) supaya harga, ongkir,
      // stok, dan total dihitung ulang dari database — bukan dari client.
      // orders + order_items dibuat dalam satu transaksi.
      const { error } = await supabase.rpc('create_order', {
        p_items: selectedItems.map(i => ({
          product_id: i.product_id,
          quantity: i.quantity,
        })),
        p_shipping_name: selectedAddress.recipient_name,
        p_shipping_phone: selectedAddress.phone,
        p_shipping_address: selectedAddress.address,
        p_shipping_city: selectedAddress.city,
        p_shipping_postal: selectedAddress.postal_code,
        p_payment_method: payment,
        p_notes: notes || null,
        p_estimated_delivery: estimateDelivery(selectedAddress.province, selectedAddress.city),
      })

      if (error) throw error

      if (!buyNowId) {
        await Promise.all(selectedItems.map(i => removeItem(i.product_id)))
      }
      setDone(true)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal membuat pesanan. Silakan coba lagi.'
      toast.error(message)
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 pt-16">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-3">Pesanan Berhasil!</h2>
          <p className="text-gray-500 mb-8">
            Terima kasih telah berbelanja di ElektroMart. Pesananmu sedang diproses.
          </p>
          <div className="flex gap-4 justify-center">
            <button onClick={() => router.push('/account')} className="btn-outline">Lihat Pesanan</button>
            <button onClick={() => router.push('/products')} className="btn-primary">Belanja Lagi</button>
          </div>
        </div>
      </div>
    )
  }

  if (buyNowId && buyNowLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-center">
        <p className="text-gray-500">Memuat produk...</p>
      </div>
    )
  }

  if (buyNowId && !buyNowProduct) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-center">
        <ShoppingCart className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-gray-800 mb-2">Produk tidak ditemukan</h1>
        <p className="text-gray-500 text-sm mb-6">Produk yang ingin dibeli tidak tersedia.</p>
        <Link href="/products" className="btn-primary inline-block">Kembali Belanja</Link>
      </div>
    )
  }

  if (buyNowId && buyNowProduct && buyNowProduct.stock <= 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-center">
        <ShoppingCart className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-gray-800 mb-2">Stok produk habis</h1>
        <p className="text-gray-500 text-sm mb-6">Produk ini sedang tidak tersedia untuk dibeli.</p>
        <Link href={`/products/${buyNowProduct.slug}`} className="btn-primary inline-block">Lihat Produk</Link>
      </div>
    )
  }

  if (!buyNowId && items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-center">
        <ShoppingCart className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-gray-800 mb-2">Keranjang masih kosong</h1>
        <p className="text-gray-500 text-sm mb-6">Tambahkan produk dulu sebelum checkout.</p>
        <Link href="/products" className="btn-primary inline-block">
          Mulai Belanja
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-40">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">{buyNowId ? 'Beli Langsung' : 'Checkout'}</h1>

      {!user && (
        <div className="card p-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-gray-600 text-sm">
            Kamu menjelajah sebagai tamu. Keranjang tetap tersimpan — masuk untuk menyelesaikan pesanan.
          </p>
          <button type="button" onClick={() => router.push('/auth/login')} className="btn-primary text-sm whitespace-nowrap">
            Masuk
          </button>
        </div>
      )}

      {/* Alamat Pengiriman */}
      <div className="card p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-gray-800 font-bold flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand" /> Alamat Pengiriman
          </h2>
          {selectedAddress && (
            <button type="button" onClick={openPicker} className="text-brand text-sm font-semibold hover:text-brand-light">
              Ubah
            </button>
          )}
        </div>

        {selectedAddress ? (
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-brand/15 flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4 h-4 text-brand" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-gray-800 font-semibold text-sm">
                {selectedAddress.recipient_name}
                <span className="text-gray-500 font-normal ml-2">{selectedAddress.phone}</span>
              </p>
              <p className="text-gray-600 text-sm mt-1 leading-relaxed">
                {selectedAddress.address}, {selectedAddress.city}
                {selectedAddress.province ? `, ${selectedAddress.province}` : ''}
                {selectedAddress.postal_code ? ` ${selectedAddress.postal_code}` : ''}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="badge bg-brand/10 text-brand text-xs">{selectedAddress.label ?? 'Alamat'}</span>
                {selectedAddress.is_default && (
                  <span className="badge bg-green-100 text-green-600 text-xs">Utama</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={openPicker}
            className="w-full flex items-center justify-center gap-2 border border-dashed border-surface-border rounded-lg py-6 text-gray-500 hover:text-brand hover:border-brand transition-colors"
          >
            <Plus className="w-5 h-5" /> Tambah Alamat Pengiriman
          </button>
        )}
      </div>

      {/* Produk Dipesan */}
      <div className="card mb-4">
        <div className="px-5 py-4 border-b border-surface-border flex items-center justify-between">
          <h2 className="text-gray-800 font-bold">Produk Dipesan</h2>
          {!buyNowId && (
          <button
            type="button"
            onClick={toggleAll}
            className="flex items-center gap-1.5 text-gray-600 text-xs font-semibold"
          >
            <span className={`w-4 h-4 rounded-sm border flex items-center justify-center ${allSelected ? 'bg-brand border-brand' : 'border-gray-300'}`}>
              {allSelected && <Check className="w-3 h-3 text-white" />}
            </span>
            Pilih Semua
          </button>
          )}
        </div>
        <div className="divide-y divide-surface-border">
          {(buyNowId ? selectedItems : items).map(item => {
            const checked = buyNowId ? true : !effectiveUnselected.includes(item.product_id)
            return (
              <div
                key={item.product_id}
                onClick={() => toggleItem(item.product_id)}
                className={`px-5 py-4 flex gap-3 items-center cursor-pointer select-none transition-opacity ${checked ? '' : 'opacity-45'}`}
              >
                {!buyNowId && (
                <span className={`w-4 h-4 rounded-sm border flex items-center justify-center flex-shrink-0 ${checked ? 'bg-brand border-brand' : 'border-gray-300'}`}>
                  {checked && <Check className="w-3 h-3 text-white" />}
                </span>
                )}
                <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-surface flex-shrink-0">
                  <Image
                    src={mediaSrc(item.product.images[0])}
                    alt={item.product.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-gray-800 text-sm font-medium line-clamp-2">{item.product.name}</p>
                  <p className="text-gray-500 text-xs mt-1">x{item.quantity}</p>
                </div>
                <span className="text-gray-800 text-sm font-semibold flex-shrink-0">
                  {formatRupiah(item.product.price * item.quantity)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Opsi Pengiriman */}
      <div className="card p-5 mb-4">
        <h2 className="text-gray-800 font-bold flex items-center gap-2 mb-3">
          <Truck className="w-5 h-5 text-brand" /> Opsi Pengiriman
        </h2>
        <div className="flex items-center justify-between border border-brand rounded-lg px-4 py-3">
          <div>
            <p className="text-gray-800 text-sm font-medium">Reguler</p>
            <p className="text-gray-500 text-xs mt-0.5">
              Estimasi tiba {eta} • JNE / J&amp;T / SiCepat
            </p>
          </div>
          <span className={shipping === 0 ? 'text-green-600 text-sm font-bold' : 'text-gray-800 text-sm font-semibold'}>
            {shipping === 0 ? 'GRATIS' : formatRupiah(shipping)}
          </span>
        </div>
      </div>

      {/* Pesan */}
      <div className="card p-5 mb-4">
        <h2 className="text-gray-800 font-bold flex items-center gap-2 mb-3">
          <MessageSquare className="w-5 h-5 text-brand" /> Pesan untuk Penjual
        </h2>
        <input
          value={notes}
          onChange={e => setNotes(e.target.value)}
          className="input w-full"
          placeholder="Tinggalkan pesan (opsional), mis. warna atau waktu pengiriman"
        />
      </div>

      {/* Metode Pembayaran */}
      <div className="card p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-gray-800 font-bold flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-brand" /> Metode Pembayaran
          </h2>
          <button
            type="button"
            onClick={() => { setPendingPayment(payment); setPaymentOpen(true) }}
            className="text-brand text-sm font-semibold hover:text-brand-light"
          >
            Ubah
          </button>
        </div>
        <button
          type="button"
          onClick={() => { setPendingPayment(payment); setPaymentOpen(true) }}
          className="w-full flex items-center gap-3 border border-surface-border rounded-lg px-4 py-3 hover:border-brand transition-colors"
        >
          <span className="text-2xl">{paymentMeta.icon}</span>
          <span className="flex-1 text-left">
            <span className="block text-gray-800 text-sm font-medium">{paymentMeta.label}</span>
            <span className="block text-gray-500 text-xs mt-0.5">{paymentMeta.desc}</span>
          </span>
          <ChevronRight className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      {/* Ringkasan */}
      <div className="card p-5 mb-4">
        <h2 className="text-gray-800 font-bold mb-3">Ringkasan Pesanan</h2>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal produk</span>
            <span className="text-gray-800">{formatRupiah(total)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Total ongkos kirim</span>
            <span className={shipping === 0 ? 'text-green-600' : 'text-gray-800'}>
              {shipping === 0 ? 'GRATIS' : formatRupiah(shipping)}
            </span>
          </div>
          <div className="flex justify-between font-bold pt-3 border-t border-surface-border">
            <span className="text-gray-800">Total Pembayaran</span>
            <span className="text-brand text-lg">{formatRupiah(total + shipping)}</span>
          </div>
        </div>
      </div>

      {/* Sticky bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur border-t border-surface-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div>
            <p className="text-gray-500 text-xs">Total Pembayaran</p>
            <p className="text-brand text-xl font-bold">{formatRupiah(total + shipping)}</p>
          </div>
          <button
            type="button"
            onClick={handleOrder}
            disabled={submitting || selectedItems.length === 0}
            className="btn-primary px-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Memproses...' : 'Buat Pesanan'}
          </button>
        </div>
      </div>

      {/* Sheet: pilih alamat / tambah alamat */}
      {pickerOpen && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/50" onClick={() => !savingAddress && setPickerOpen(false)} />
          <div className="absolute bottom-0 inset-x-0 bg-white rounded-t-2xl max-h-[85vh] flex flex-col">
            <div className="px-5 py-4 border-b border-surface-border flex items-center justify-between">
              <h2 className="text-gray-800 font-bold">
                {pickerMode === 'list' ? 'Pilih Alamat Pengiriman' : 'Tambah Alamat Baru'}
              </h2>
              <button type="button" onClick={() => setPickerOpen(false)} className="text-gray-500 hover:text-gray-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            {pickerMode === 'list' ? (
              <>
                <div className="px-5 py-4 overflow-y-auto space-y-3">
                  {addresses.map(address => (
                    <button
                      key={address.id}
                      type="button"
                      onClick={() => { setSelectedId(address.id); setPickerOpen(false) }}
                      className={`w-full text-left border rounded-lg p-4 transition-colors ${
                        address.id === selectedId ? 'border-brand bg-brand/5' : 'border-surface-border hover:border-brand'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-gray-800 font-semibold text-sm">{address.recipient_name}</span>
                        <span className="text-gray-500 text-xs">{address.phone}</span>
                        <span className="badge bg-brand/10 text-brand text-[10px]">{address.label ?? 'Alamat'}</span>
                        {address.is_default && (
                          <span className="badge bg-green-100 text-green-600 text-[10px]">Utama</span>
                        )}
                      </div>
                      <p className="text-gray-600 text-sm mt-1.5 leading-relaxed">
                        {address.address}, {address.city}
                        {address.province ? `, ${address.province}` : ''}
                        {address.postal_code ? ` ${address.postal_code}` : ''}
                      </p>
                    </button>
                  ))}
                </div>
                <div className="px-5 py-4 border-t border-surface-border">
                  <button
                    type="button"
                    onClick={() => { setAddrForm(emptyAddress); setPickerMode('form') }}
                    className="w-full flex items-center justify-center gap-2 border border-dashed border-surface-border rounded-lg py-3 text-brand text-sm font-semibold hover:border-brand"
                  >
                    <Plus className="w-4 h-4" /> Tambah Alamat Baru
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="px-5 py-4 overflow-y-auto space-y-4">
                  <div>
                    <label className="block text-sm text-gray-500 mb-1.5">Label Alamat</label>
                    <div className="flex gap-2">
                      {LABELS.map(label => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setAddr('label', label)}
                          className={`px-4 py-2 rounded-sm border text-sm font-medium transition-colors ${
                            addrForm.label === label
                              ? 'border-brand bg-brand/10 text-brand'
                              : 'border-surface-border text-gray-500 hover:border-brand'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-500 mb-1.5">Nama Penerima</label>
                      <input value={addrForm.recipient_name} onChange={e => setAddr('recipient_name', e.target.value)} className="input" placeholder="John Doe" />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1.5">Nomor Telepon</label>
                      <input value={addrForm.phone} onChange={e => setAddr('phone', e.target.value)} className="input" placeholder="08123456789" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-500 mb-1.5">Alamat Lengkap</label>
                    <textarea
                      value={addrForm.address}
                      onChange={e => setAddr('address', e.target.value)}
                      rows={2}
                      className="input resize-none"
                      placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan"
                    />
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm text-gray-500 mb-1.5">Kota / Kabupaten</label>
                      <input value={addrForm.city} onChange={e => setAddr('city', e.target.value)} className="input" placeholder="Bojonegoro" />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1.5">Provinsi</label>
                      <select value={addrForm.province} onChange={e => setAddr('province', e.target.value)} className="input">
                        {PROVINCES.map(p => (
                          <option key={p} value={p} className="bg-white text-gray-800">{p}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 mb-1.5">Kode Pos</label>
                      <input value={addrForm.postal_code} onChange={e => setAddr('postal_code', e.target.value)} className="input" placeholder="12345" />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addrForm.is_default}
                      onChange={e => setAddr('is_default', e.target.checked)}
                      className="accent-brand"
                    />
                    Jadikan alamat utama
                  </label>
                </div>
                <div className="px-5 py-4 border-t border-surface-border flex justify-end gap-3">
                  {addresses.length > 0 && (
                    <button type="button" onClick={() => setPickerMode('list')} className="btn-outline px-4 py-2 text-sm" disabled={savingAddress}>
                      Kembali
                    </button>
                  )}
                  <button type="button" onClick={saveAddress} className="btn-primary px-5 py-2 text-sm" disabled={savingAddress}>
                    {savingAddress ? 'Menyimpan...' : 'Simpan Alamat'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Sheet: metode pembayaran (gaya Shopee) */}
      {paymentOpen && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/50" onClick={() => setPaymentOpen(false)} />
          <div className="absolute bottom-0 inset-x-0 bg-white rounded-t-2xl">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-gray-900 font-bold">Pilih Metode Pembayaran</h2>
              <button type="button" onClick={() => setPaymentOpen(false)} className="text-gray-500 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-3 max-h-[55vh] overflow-y-auto divide-y divide-gray-100">
              {PAYMENT_METHODS.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPendingPayment(m.id)}
                  className="w-full flex items-center gap-3 py-3.5 text-left"
                >
                  <span className="text-2xl">{m.icon}</span>
                  <span className="flex-1">
                    <span className="block text-gray-900 text-sm font-medium">{m.label}</span>
                    <span className="block text-gray-500 text-xs mt-0.5">{m.desc}</span>
                  </span>
                  <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    pendingPayment === m.id ? 'border-[#ee4d2d]' : 'border-gray-300'
                  }`}>
                    {pendingPayment === m.id && <span className="w-2.5 h-2.5 rounded-full bg-[#ee4d2d]" />}
                  </span>
                </button>
              ))}
            </div>
            <div className="px-5 py-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => { setPayment(pendingPayment); setPaymentOpen(false) }}
                className="w-full bg-[#ee4d2d] hover:bg-[#d73211] text-white font-bold rounded-md py-3 transition-colors"
              >
                Pilih Metode Pembayaran
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
