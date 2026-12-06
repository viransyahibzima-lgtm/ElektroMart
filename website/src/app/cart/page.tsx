'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Trash2, ShoppingBag, Minus, Plus, Tag, CheckSquare, Square } from 'lucide-react'
import { useState } from 'react'
import { useCartStore } from '@/stores/cartStore'
import { formatRupiah } from '@/lib/utils'
import { mediaSrc } from '@/lib/media'
import { FREE_SHIPPING_MIN, shippingCost } from '@/lib/shipping'

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalItems, totalPrice } = useCartStore()
  // Model seleksi "unselected" agar item baru otomatis tercentang dan sinkron dengan keranjang.
  const [unselected, setUnselected] = useState<string[]>([])

  const total = totalPrice()
  const count = totalItems()
  const effectiveUnselected = unselected.filter(id => items.some(i => i.product_id === id))
  const selectedItems = items.filter(i => !effectiveUnselected.includes(i.product_id))
  const selectedTotal = selectedItems.reduce((s, i) => s + i.product.price * i.quantity, 0)
  const shipping = shippingCost(selectedTotal)
  const allSelected = effectiveUnselected.length === 0
  const selectedCount = selectedItems.reduce((s, i) => s + i.quantity, 0)

  const toggleSelect = (id: string) =>
    setUnselected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const toggleAll = () =>
    setUnselected(allSelected ? items.map(i => i.product_id) : [])

  const checkoutHref = (() => {
    const ids = selectedItems.map(i => i.product_id)
    return ids.length > 0 ? `/checkout?selected=${ids.join(',')}` : '/cart'
  })()

  if (count === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <ShoppingBag className="w-24 h-24 text-gray-200 mx-auto mb-6" />
        <h2 className="text-xl font-bold text-gray-700 mb-2">Keranjang Belanja Kosong</h2>
        <p className="text-gray-400 mb-8 text-sm">Yuk mulai belanja dan tambahkan produk ke keranjang!</p>
        <Link href="/products" className="btn-primary">Belanja Sekarang</Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-2 sm:px-4 py-4 pb-36 lg:pb-4">
      <h1 className="text-lg font-bold text-gray-800 mb-4">Keranjang Belanja</h1>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Items */}
        <div className="lg:col-span-2 space-y-2">
          {/* Select all */}
          <div className="bg-white rounded-sm border border-gray-100 px-4 py-3 flex items-center gap-3">
            <button onClick={toggleAll} aria-label="Pilih semua">
              {allSelected
                ? <CheckSquare className="w-5 h-5 text-brand" />
                : <Square className="w-5 h-5 text-gray-400" />}
            </button>
            <span className="text-sm text-gray-600 font-medium">Pilih Semua ({items.length})</span>
            {selectedItems.length > 0 && (
              <button
                onClick={async () => {
                  const ids = selectedItems.map(i => i.product_id)
                  await Promise.all(ids.map(id => removeItem(id)))
                  setUnselected(prev => prev.filter(id => !ids.includes(id)))
                }}
                className="ml-auto text-xs text-gray-400 hover:text-red-500 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus Dipilih
              </button>
            )}
          </div>

          {/* Cart items */}
          {items.map(item => (
            <div key={item.product_id} className="bg-white rounded-sm border border-gray-100 px-4 py-4">
              <div className="flex gap-3">
                {/* Checkbox */}
                <button onClick={() => toggleSelect(item.product_id)} className="flex-shrink-0 mt-1" aria-label="Pilih item">
                  {!effectiveUnselected.includes(item.product_id)
                    ? <CheckSquare className="w-5 h-5 text-brand" />
                    : <Square className="w-5 h-5 text-gray-400" />}
                </button>

                {/* Image */}
                <Link href={`/products/${item.product.slug}`} className="relative w-20 h-20 flex-shrink-0 border border-gray-100 rounded">
                  <Image
                    src={mediaSrc(item.product.images[0])}
                    alt={item.product.name}
                    fill
                    className="object-cover rounded"
                    unoptimized
                  />
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${item.product.slug}`} className="text-sm text-gray-700 hover:text-brand transition-colors line-clamp-2">
                    {item.product.name}
                  </Link>
                  {item.product.brand && (
                    <div className="flex items-center gap-1 mt-1">
                      <Tag className="w-3 h-3 text-gray-400" />
                      <span className="text-xs text-gray-400">{item.product.brand}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-brand font-bold">{formatRupiah(item.product.price)}</span>
                    <div className="flex items-center gap-1 border border-gray-200 rounded-sm overflow-hidden">
                      <button
                        onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors"
                        aria-label="Kurangi"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium text-gray-700">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                        disabled={item.quantity >= item.product.stock}
                        className="w-7 h-7 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Tambah"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Delete */}
                <button
                  onClick={() => { removeItem(item.product_id); setUnselected(s => s.filter(x => x !== item.product_id)) }}
                  className="text-gray-300 hover:text-red-400 transition-colors flex-shrink-0 self-start"
                  aria-label="Hapus"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Subtotal */}
              <div className="mt-2 pt-2 border-t border-gray-50 text-right text-xs text-gray-400">
                Subtotal: <span className="text-brand font-semibold text-sm">{formatRupiah(item.product.price * item.quantity)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Summary — Shopee sticky style */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-sm border border-gray-100 p-4 lg:sticky lg:top-24">
            <h2 className="text-base font-bold text-gray-800 mb-4 pb-3 border-b border-gray-100">
              Ringkasan Belanja
            </h2>

            <div className="space-y-2 mb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Subtotal ({selectedCount} barang)</span>
                <span className="text-gray-700">{formatRupiah(selectedTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Ongkos Kirim</span>
                <span className={shipping === 0 ? 'text-green-500 font-medium' : 'text-gray-700'}>
                  {shipping === 0 ? 'GRATIS' : formatRupiah(shipping)}
                </span>
              </div>
              {shipping > 0 && (
                <p className="text-xs text-gray-400 bg-green-50 px-3 py-1.5 rounded">
                  Tambah {formatRupiah(FREE_SHIPPING_MIN - selectedTotal)} lagi untuk gratis ongkir
                </p>
              )}
            </div>

            <div className="flex justify-between font-bold text-base mb-4 pt-3 border-t border-gray-100">
              <span className="text-gray-800">Total Pembayaran</span>
              <span className="text-brand">{formatRupiah(selectedTotal + shipping)}</span>
            </div>

            <Link
              href={checkoutHref}
              aria-disabled={selectedItems.length === 0}
              className={`btn-primary w-full flex items-center justify-center gap-2 text-sm ${selectedItems.length === 0 ? 'opacity-50 pointer-events-none' : ''}`}
            >
              Beli ({selectedCount} barang)
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile sticky checkout bar */}
      <div className="lg:hidden fixed bottom-14 left-0 right-0 bg-white border-t border-gray-200 px-4 py-3 flex items-center justify-between gap-4 z-30">
        <div>
          <p className="text-xs text-gray-400">Total Pembayaran</p>
          <p className="text-brand font-bold text-base">{formatRupiah(selectedTotal + shipping)}</p>
        </div>
        <Link
          href={checkoutHref}
          aria-disabled={selectedItems.length === 0}
          className={`btn-primary flex items-center gap-2 text-sm px-6 py-2.5 whitespace-nowrap ${selectedItems.length === 0 ? 'opacity-50 pointer-events-none' : ''}`}
        >
          Beli ({selectedCount})
        </Link>
      </div>
    </div>
  )
}
