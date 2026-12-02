'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import type { Category } from '@/types/database'

interface Props {
  categories: Category[]
  currentCategory?: string
  currentSort?: string
  currentQuery?: string
}

export default function ProductFilters({ categories, currentCategory }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    params.delete('page')
    router.push(`/products?${params.toString()}`)
  }

  return (
    <div className="space-y-2">
      <div className="bg-white rounded-sm border border-gray-100">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
          <span className="text-sm font-bold text-gray-800">Filter</span>
        </div>
        <div className="py-2">
          <p className="px-4 py-1.5 text-xs font-semibold text-gray-500 uppercase">Kategori</p>
          <button
            onClick={() => updateFilter('category', '')}
            className={cn(
              'w-full text-left px-4 py-2 text-sm transition-colors',
              !currentCategory ? 'text-brand bg-orange-50 border-l-2 border-brand' : 'text-gray-600 hover:bg-gray-50'
            )}
          >
            Semua
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => updateFilter('category', cat.slug)}
              className={cn(
                'w-full text-left px-4 py-2 text-sm transition-colors',
                currentCategory === cat.slug ? 'text-brand bg-orange-50 border-l-2 border-brand' : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
