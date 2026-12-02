import { createClient } from '@/lib/supabase/server'
import ProductCard from '@/components/products/ProductCard'
import ProductFilters from '@/components/products/ProductFilters'
import MobileFilterDrawer from '@/components/products/MobileFilterDrawer'
import type { Product, Category } from '@/types/database'
import { SlidersHorizontal, ChevronRight } from 'lucide-react'

interface Props {
  searchParams: { category?: string; q?: string; sort?: string; page?: string }
}

const PAGE_SIZE = 20

export default async function ProductsPage({ searchParams }: Props) {
  const supabase = createClient()
  const page = parseInt(searchParams.page ?? '1')
  const offset = (page - 1) * PAGE_SIZE

  let query = supabase
    .from('products')
    .select('*, category:categories(*)', { count: 'exact' })
    .eq('is_active', true)

  if (searchParams.category) {
    const { data: cat } = await supabase.from('categories').select('id').eq('slug', searchParams.category).single()
    if (cat) query = query.eq('category_id', cat.id)
  }
  if (searchParams.q) query = query.ilike('name', `%${searchParams.q}%`)

  switch (searchParams.sort) {
    case 'price_asc':  query = query.order('price', { ascending: true }); break
    case 'price_desc': query = query.order('price', { ascending: false }); break
    case 'rating':     query = query.order('rating', { ascending: false }); break
    default:           query = query.order('created_at', { ascending: false })
  }

  const { data: products, count } = await query.range(offset, offset + PAGE_SIZE - 1)
  const { data: categories } = await supabase.from('categories').select('*').order('name')
  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE)

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 py-3">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-xs text-gray-400 mb-3 bg-white px-3 py-2 rounded-sm">
        <a href="/" className="hover:text-brand">Home</a>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-600">{searchParams.q ? `Hasil "${searchParams.q}"` : searchParams.category ?? 'Semua Produk'}</span>
      </div>

      <div className="flex gap-3">
        {/* Sidebar */}
        <aside className="w-48 flex-shrink-0 hidden md:block">
          <ProductFilters
            categories={(categories as Category[]) ?? []}
            currentCategory={searchParams.category}
            currentSort={searchParams.sort}
            currentQuery={searchParams.q}
          />
        </aside>

        {/* Main */}
        <div className="flex-1 min-w-0">
          {/* Sort bar */}
          <div className="bg-orange-50 border border-orange-100 rounded-sm px-4 py-2.5 mb-3 flex items-center gap-4 flex-wrap">
            <MobileFilterDrawer
              categories={(categories as Category[]) ?? []}
              currentCategory={searchParams.category}
              currentSort={searchParams.sort}
              currentQuery={searchParams.q}
            />
            <span className="text-sm text-gray-600 font-medium">Urutkan:</span>
            {[
              { label: 'Terbaru', value: '' },
              { label: 'Terlaris', value: 'rating' },
              { label: 'Harga Terendah', value: 'price_asc' },
              { label: 'Harga Tertinggi', value: 'price_desc' },
            ].map(opt => {
              const isActive = (searchParams.sort ?? '') === opt.value
              return (
                <a
                  key={opt.value}
                  href={`?${new URLSearchParams({ ...searchParams, sort: opt.value, page: '1' })}`}
                  className={`text-sm px-3 py-1 rounded-sm transition-colors ${
                    isActive
                      ? 'bg-brand text-white'
                      : 'bg-white text-gray-600 hover:text-brand border border-gray-200'
                  }`}
                >
                  {opt.label}
                </a>
              )
            })}
            <span className="ml-auto text-xs text-gray-400">{count ?? 0} produk</span>
          </div>

          {/* Grid */}
          {products && products.length > 0 ? (
            <>
              <div className="bg-white rounded-sm border border-gray-100">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {(products as Product[]).map(product => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-1 mt-4">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <a
                      key={p}
                      href={`?${new URLSearchParams({ ...searchParams, page: String(p) })}`}
                      className={`w-8 h-8 rounded-sm flex items-center justify-center text-sm border transition-colors ${
                        p === page
                          ? 'bg-brand text-white border-brand'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-brand hover:text-brand'
                      }`}
                    >
                      {p}
                    </a>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-sm py-20 text-center">
              <SlidersHorizontal className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">Produk tidak ditemukan</p>
              <p className="text-gray-400 text-sm mt-1">Coba ubah filter atau kata kunci</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
