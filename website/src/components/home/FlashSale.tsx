'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Zap, ArrowRight } from 'lucide-react'
import { formatRupiah, discountPercent } from '@/lib/utils'
import { mediaSrc } from '@/lib/media'
import type { Product } from '@/types/database'

interface Props { products: Product[] }

function Countdown() {
  const [time, setTime] = useState({ h: 2, m: 0, s: 0 })

  useEffect(() => {
    const t = setInterval(() => {
      setTime(prev => {
        let { h, m, s } = prev
        s--
        if (s < 0) { s = 59; m-- }
        if (m < 0) { m = 59; h-- }
        if (h < 0) { h = 2; m = 0; s = 0 }
        return { h, m, s }
      })
    }, 1000)
    return () => clearInterval(t)
  }, [])

  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <div className="flex items-center gap-1 text-sm font-bold">
      <span className="bg-gray-800 text-white px-1.5 py-0.5 rounded text-xs">{pad(time.h)}</span>
      <span className="text-gray-600 text-xs font-bold">:</span>
      <span className="bg-gray-800 text-white px-1.5 py-0.5 rounded text-xs">{pad(time.m)}</span>
      <span className="text-gray-600 text-xs font-bold">:</span>
      <span className="bg-gray-800 text-white px-1.5 py-0.5 rounded text-xs">{pad(time.s)}</span>
    </div>
  )
}

export default function FlashSale({ products }: Props) {
  const saleProducts = products.filter(p => p.original_price && p.original_price > p.price).slice(0, 6)
  if (!saleProducts.length) return null

  return (
    <section className="bg-white rounded-sm p-4 mb-3">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="flex items-center gap-1.5 bg-brand text-white px-3 py-1.5 rounded-sm flex-shrink-0">
          <Zap className="w-4 h-4 fill-white" />
          <span className="font-extrabold text-sm uppercase tracking-wider">Flash Sale</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-gray-600 flex-shrink-0">
          <span className="text-xs text-gray-500">Berakhir dalam</span>
          <Countdown />
        </div>
        <Link href="/products?sort=price_asc" className="ml-auto flex items-center gap-1 text-brand text-xs font-medium hover:underline flex-shrink-0">
          Lihat Semua <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Products */}
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-200">
        {saleProducts.map(p => {
          const disc = discountPercent(p.original_price!, p.price)
          return (
            <Link key={p.id} href={`/products/${p.slug}`} className="flex-shrink-0 w-36 sm:w-40 group">
              <div className="border border-gray-100 rounded-sm overflow-hidden hover:shadow-md transition-shadow">
                <div className="relative aspect-square bg-gray-50">
                  <Image
                    src={mediaSrc(p.images[0])}
                    alt={p.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    unoptimized
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-brand text-white text-center text-xs font-bold py-0.5">
                    -{disc}%
                  </div>
                </div>
                <div className="p-2">
                  <p className="text-brand font-bold text-sm">{formatRupiah(p.price)}</p>
                  <p className="text-gray-400 text-xs line-through">{formatRupiah(p.original_price!)}</p>
                  {/* Stock bar */}
                  <div className="mt-1.5">
                    <div className="bg-orange-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-brand-light to-brand h-full rounded-full"
                        style={{ width: `${Math.max(10, Math.min(90, (p.stock / 100) * 100))}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">Sisa {p.stock}</p>
                  </div>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
