'use client'

import { useState } from 'react'
import { ShoppingCart, Zap, Minus, Plus } from 'lucide-react'
import { useCartStore } from '@/stores/cartStore'
import type { Product } from '@/types/database'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'

export default function ProductActions({ product }: { product: Product }) {
  const [qty, setQty] = useState(1)
  const [loading, setLoading] = useState(false)
  const addItem = useCartStore(s => s.addItem)
  const router = useRouter()

  const handleAddToCart = async () => {
    setLoading(true)
    try {
      await addItem(product, qty)
      toast.success('Ditambahkan ke keranjang!')
    } catch {
      toast.error('Gagal menambahkan ke keranjang')
    } finally {
      setLoading(false)
    }
  }

  const handleBuyNow = () => {
    if (product.stock <= 0) return
    router.push(`/checkout?buyNow=${product.id}&qty=${qty}`)
  }

  if (product.stock === 0) {
    return (
      <div className="py-3 px-4 bg-gray-100 text-gray-400 text-center rounded-sm font-medium">
        Stok Habis
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Quantity */}
      <div className="flex items-center gap-4">
        <span className="text-gray-500 text-sm w-28">Jumlah</span>
        <div className="flex items-center border border-gray-200 rounded-sm overflow-hidden">
          <button
            onClick={() => setQty(q => Math.max(1, q - 1))}
            className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-50 border-r border-gray-200 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-10 text-center text-sm font-medium text-gray-700">{qty}</span>
          <button
            onClick={() => setQty(q => Math.min(product.stock, q + 1))}
            className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-50 border-l border-gray-200 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <span className="text-gray-400 text-xs">{product.stock} tersedia</span>
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-2">
        <button
          onClick={handleAddToCart}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-brand/10 hover:bg-brand/20 text-brand border border-brand font-semibold py-3 rounded-sm transition-colors text-sm"
        >
          <ShoppingCart className="w-4 h-4" />
          + Keranjang
        </button>
        <button
          onClick={handleBuyNow}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 btn-primary text-sm py-3 rounded-sm disabled:opacity-50"
        >
          <Zap className="w-4 h-4" />
          Beli Sekarang
        </button>
      </div>
    </div>
  )
}
