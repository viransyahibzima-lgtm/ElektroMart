import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import ProductActions from '@/components/products/ProductActions'
import ReviewSection from '@/components/products/ReviewSection'
import { Star, ChevronRight, Store, ShieldCheck, Truck, RefreshCw, Tag } from 'lucide-react'
import { formatRupiah, discountPercent } from '@/lib/utils'
import { mediaSrc } from '@/lib/media'
import type { Product } from '@/types/database'

export default async function ProductDetailPage({ params }: { params: { slug: string } }) {
  const supabase = createClient()

  const { data: product } = await supabase
    .from('products')
    .select('*, category:categories(*)')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .single()

  if (!product) notFound()

  const { data: reviews } = await supabase
    .from('reviews')
    .select('*, profile:profiles(full_name, avatar_url)')
    .eq('product_id', product.id)
    .order('created_at', { ascending: false })
    .limit(10)

  const { data: related } = await supabase
    .from('products')
    .select('id, name, slug, price, images, brand, rating')
    .eq('category_id', product.category_id)
    .eq('is_active', true)
    .neq('id', product.id)
    .limit(6)

  const p = product as Product
  const isOnSale = p.original_price && p.original_price > p.price
  const discount = isOnSale ? discountPercent(p.original_price!, p.price) : 0

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 py-3">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-xs text-gray-400 mb-3 bg-white px-3 py-2 rounded-sm">
        <Link href="/" className="hover:text-brand">Home</Link>
        <ChevronRight className="w-3 h-3" />
        {p.category && (
          <>
            <Link href={`/products?category=${(p.category as { slug: string }).slug}`} className="hover:text-brand">
              {(p.category as { name: string }).name}
            </Link>
            <ChevronRight className="w-3 h-3" />
          </>
        )}
        <span className="text-gray-600 truncate max-w-xs">{p.name}</span>
      </div>

      {/* Main section */}
      <div className="bg-white rounded-sm border border-gray-100 p-4 mb-3">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Left: images */}
          <div>
            <div className="relative aspect-square rounded overflow-hidden border border-gray-100 bg-gray-50 mb-3">
              <Image
                src={mediaSrc(p.images[0])}
                alt={p.name}
                fill
                className="object-contain"
                unoptimized
                priority
              />
              {isOnSale && (
                <div className="absolute top-3 left-3 bg-brand text-white text-sm font-bold px-2 py-1 rounded">
                  -{discount}%
                </div>
              )}
            </div>
            {p.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {p.images.map((img, i) => (
                  <div key={i} className="relative w-16 h-16 border border-gray-200 rounded flex-shrink-0 hover:border-brand transition-colors cursor-pointer">
                    <Image src={mediaSrc(img)} alt="" fill className="object-contain" unoptimized />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: info */}
          <div>
            <h1 className="text-lg font-medium text-gray-800 mb-3 leading-snug">{p.name}</h1>

            {/* Rating */}
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
              {p.rating > 0 && (
                <>
                  <div className="flex items-center gap-1">
                    <span className="text-brand font-bold underline">{p.rating.toFixed(1)}</span>
                    <div className="flex">
                      {[1,2,3,4,5].map(s => (
                        <Star key={s} className={`w-3.5 h-3.5 ${s <= Math.round(p.rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                      ))}
                    </div>
                  </div>
                  <span className="text-gray-300">|</span>
                  <span className="text-gray-500 text-sm">{p.review_count} Penilaian</span>
                </>
              )}
            </div>

            {/* Price */}
            <div className="bg-orange-50 px-4 py-4 rounded-sm mb-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-3xl font-bold text-brand">{formatRupiah(p.price)}</span>
                {isOnSale && (
                  <>
                    <span className="text-gray-400 text-base line-through">{formatRupiah(p.original_price!)}</span>
                    <span className="bg-brand text-white text-xs font-bold px-2 py-0.5 rounded">{discount}% OFF</span>
                  </>
                )}
              </div>
            </div>

            {/* Shipping info */}
            <div className="space-y-2 mb-4 text-sm">
              <div className="flex gap-3">
                <span className="text-gray-400 w-28 flex-shrink-0">Pengiriman</span>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <Truck className="w-4 h-4 text-brand" />
                  <span>Gratis ongkir min. Rp 500.000</span>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="text-gray-400 w-28 flex-shrink-0">Stok</span>
                <span className={`font-medium ${p.stock > 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {p.stock > 0 ? `${p.stock} tersedia` : 'Habis'}
                </span>
              </div>
              {p.brand && (
                <div className="flex gap-3">
                  <span className="text-gray-400 w-28 flex-shrink-0">Brand</span>
                  <div className="flex items-center gap-1 text-brand">
                    <Tag className="w-3.5 h-3.5" />
                    <span>{p.brand}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <ProductActions product={p} />

            {/* Guarantees */}
            <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-2">
              {[
                { icon: ShieldCheck, label: 'Garansi Resmi' },
                { icon: RefreshCw, label: '7 Hari Return' },
                { icon: Store, label: '100% Original' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-1 text-center">
                  <Icon className="w-5 h-5 text-brand" />
                  <span className="text-xs text-gray-500">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Description + Specs */}
      <div className="bg-white rounded-sm border border-gray-100 p-5 mb-3">
        <h2 className="text-base font-bold text-gray-800 mb-4 pb-2 border-b border-brand border-opacity-20 relative">
          <span className="absolute bottom-0 left-0 w-24 h-0.5 bg-brand" />
          Spesifikasi Produk
        </h2>
        {p.description && (
          <p className="text-sm text-gray-600 mb-4 leading-relaxed">{p.description}</p>
        )}
        {p.specifications && Object.keys(p.specifications).length > 0 && (
          <div className="grid sm:grid-cols-2 gap-x-8">
            {Object.entries(p.specifications).map(([key, val]) => (
              <div key={key} className="flex py-2 border-b border-gray-50">
                <span className="text-gray-400 text-sm w-40 flex-shrink-0 capitalize">{key}</span>
                <span className="text-gray-700 text-sm break-words">
                  {typeof val === 'string' ? val : val == null ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reviews */}
      <div className="bg-white rounded-sm border border-gray-100 p-5 mb-3">
        <ReviewSection product={p} reviews={reviews ?? []} />
      </div>

      {/* Related products */}
      {related && related.length > 0 && (
        <div className="bg-white rounded-sm border border-gray-100 p-4">
          <h2 className="text-base font-bold text-gray-800 mb-4">Produk Serupa</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {(related as Product[]).map(rp => (
              <Link key={rp.id} href={`/products/${rp.slug}`} className="group">
                <div className="relative aspect-square rounded border border-gray-100 overflow-hidden bg-gray-50 mb-1">
                  <Image
                    src={mediaSrc(rp.images?.[0])}
                    alt={rp.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform"
                    unoptimized
                  />
                </div>
                <p className="text-xs text-gray-600 line-clamp-2 mb-0.5">{rp.name}</p>
                <p className="text-brand text-xs font-bold">{formatRupiah(rp.price)}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
