'use client'

import { useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import ProductFilters from './ProductFilters'
import type { Category } from '@/types/database'

interface Props {
  categories: Category[]
  currentCategory?: string
  currentSort?: string
  currentQuery?: string
}

export default function MobileFilterDrawer({ categories, currentCategory, currentSort, currentQuery }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Tombol Filter - hanya di mobile */}
      <button
        onClick={() => setOpen(true)}
        className="md:hidden flex items-center gap-2 text-sm bg-white border border-gray-200 px-3 py-1.5 rounded-sm text-gray-600 hover:border-brand hover:text-brand transition-colors"
      >
        <SlidersHorizontal className="w-4 h-4" />
        Filter
      </button>

      {/* Overlay + Drawer */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40 md:hidden"
              onClick={() => setOpen(false)}
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="fixed left-0 top-0 h-full w-72 bg-white z-50 md:hidden overflow-y-auto shadow-xl"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <span className="font-bold text-gray-800">Filter</span>
                <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4">
                <ProductFilters
                  categories={categories}
                  currentCategory={currentCategory}
                  currentSort={currentSort}
                  currentQuery={currentQuery}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
