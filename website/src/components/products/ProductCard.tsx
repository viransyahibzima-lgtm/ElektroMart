'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShoppingCart, Star, Heart } from 'lucide-react'
import { useState } from 'react'
import { useCartStore } from '@/stores/cartStore'
import { useAuthStore } from '@/stores/authStore'
import { formatRupiah, discountPercent } from '@/lib/utils'
import { mediaSrc } from '@/lib/media'
import type { Product } from '@/types/database'
import toast from 'react-hot-toast'

export default function ProductCard({ product }: { product: Product }) {
  const [isWished, setIsWished] = useState(false)
  const addItem = useCartStore(s => s.addItem)
  const user = useAuthStore(s => s.user)
  const router = useRouter()
  const isOnSale = product.original_price && product.original_price > product.price
  const discount = isOnSale ? discountPercent(product.original_price!, product.price) : 0

  const requireLogin = () => {
    if (user) return true
    toast.error('Masuk dulu untuk menambahkan ke keranjang')
    router.push(`/auth/login?next=${encodeURIComponent(window.location.pathname)}`)
    return false
  }

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!requireLogin()) return
    await addItem(product)
    toast.success('Ditambahkan ke keranjang!')
  }

  const handleBuyNow = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!requireLogin()) return
    await addItem(product)
    router.push('/checkout')
  }

  return (
    <Link href={`/products/${product.slug}`}>
      <div className="group bg-white hover:shadow-md transition-shadow border-r border-b border-gray-100 relative">
        {/* Image */}
        <div className="relative aspect-square overflow-hidden bg-gray-50">
          <Image
            src={mediaSrc(product.images[0])}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, 20vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            unoptimized
          />
          {/* Discount badge */}
          {isOnSale && (
            <div className="absolute top-0 left-0 bg-brand text-white text-xs font-bold px-1.5 py-0.5 rounded-br">
              -{discount}%
            </div>
          )}
          {/* Wishlist */}
          <button
            onClick={e => { e.preventDefault(); setIsWished(!isWished) }}
            className="absolute top-1 right-1 p-1 rounded-full bg-white/80 opacity-0 group-hover:opacity-100 transition-opacity shadow"
          >
            <Heart className={`w-3.5 h-3.5 ${isWished ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
          </button>
        </div>

        {/* Info */}
        <div className="p-2">
          <p className="text-gray-700 text-xs leading-tight line-clamp-2 mb-1.5 min-h-[32px]">
            {product.name}
          </p>
          <p className="text-brand font-bold text-sm mb-0.5">{formatRupiah(product.price)}</p>
          {isOnSale && (
            <p className="text-gray-400 text-xs line-through">{formatRupiah(product.original_price!)}</p>
          )}

          {/* Rating + sold */}
          <div className="flex items-center gap-1 mt-1">
            {product.rating > 0 && (
              <>
                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                <span className="text-xs text-gray-400">{product.rating.toFixed(1)}</span>
                <span className="text-gray-300 text-xs mx-0.5">|</span>
              </>
            )}
            <span className="text-xs text-gray-400">Terjual {product.review_count * 3}</span>
          </div>

          {/* Location pill */}
          <div className="mt-1.5">
            <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">Jakarta</span>
          </div>

          {/* Beli + Keranjang */}
          {/* Desktop: 2 tombol muncul saat hover | Mobile: 1 tombol keranjang (ikon saja) selalu tampil */}
          <div className="mt-2">
            {/* Mobile only — selalu tampil, hanya ikon keranjang */}
            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0}
              className="sm:hidden w-full bg-brand text-white text-xs font-semibold py-1.5 rounded-sm flex items-center justify-center disabled:opacity-50"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
            </button>

            {/* Desktop only — muncul saat hover */}
            <div className="hidden sm:flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleBuyNow}
                disabled={product.stock === 0}
                className="flex-1 bg-orange-50 hover:bg-brand hover:text-white text-brand border border-brand text-xs font-semibold py-1.5 rounded-sm transition-colors flex items-center justify-center"
              >
                {product.stock === 0 ? 'Habis' : 'Beli'}
              </button>
              <button
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                className="flex-1 bg-brand hover:bg-brand-dark text-white border border-brand text-xs font-semibold py-1.5 rounded-sm transition-colors flex items-center justify-center"
              >
                <ShoppingCart className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
