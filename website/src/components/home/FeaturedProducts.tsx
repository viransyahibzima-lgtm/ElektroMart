'use client'

import Link from 'next/link'
import { Flame, ArrowRight } from 'lucide-react'
import ProductCard from '@/components/products/ProductCard'
import type { Product } from '@/types/database'

interface Props { products: Product[] }

export default function FeaturedProducts({ products }: Props) {
  if (!products.length) return null
  return (
    <section className="bg-white rounded-sm p-4 mb-3">
      {/* Header - Shopee style red gradient */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-brand" />
            <h2 className="text-base font-bold text-brand uppercase tracking-wide">
              Produk Pilihan
            </h2>
          </div>
          <span className="text-xs text-gray-400 hidden sm:inline">Khusus untukmu</span>
        </div>
        <Link
          href="/products"
          className="flex items-center gap-1 text-brand text-xs font-medium hover:underline"
        >
          Lihat Semua <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-0 border border-gray-100 rounded-sm overflow-hidden">
        {products.map(p => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}
