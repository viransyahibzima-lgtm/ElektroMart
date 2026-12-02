'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, LayoutGrid, ShoppingCart, User } from 'lucide-react'
import { useCartStore } from '@/stores/cartStore'
import { cn } from '@/lib/utils'

const items = [
  { href: '/', label: 'Beranda', icon: Home },
  { href: '/products', label: 'Kategori', icon: LayoutGrid },
  { href: '/cart', label: 'Keranjang', icon: ShoppingCart },
  { href: '/account', label: 'Akun', icon: User },
]

export default function MobileBottomNav() {
  const pathname = usePathname()
  const totalItems = useCartStore(s => s.totalItems())
  const [mounted, setMounted] = useState(false)
  const cartCount = mounted ? totalItems : 0

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-surface-border">
      <div className="grid grid-cols-4">
        {items.map(item => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors',
                active ? 'text-brand' : 'text-gray-500'
              )}
            >
              <span className="relative">
                <Icon className="w-5 h-5" />
                {item.href === '/cart' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-brand text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                    {cartCount > 99 ? '99' : cartCount}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
