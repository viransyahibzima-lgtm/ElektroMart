'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ShieldCheck, Store } from 'lucide-react'
import { cn } from '@/lib/utils'

const links = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/products', label: 'Produk' },
  { href: '/admin/content', label: 'Konten' },
  { href: '/admin/orders', label: 'Pesanan' },
  { href: '/admin/users', label: 'Pengguna' },
]

export default function AdminNavbar() {
  const pathname = usePathname()

  return (
    <div className="bg-brand text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-2 border-b border-white/15">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-sm font-semibold">Panel Admin</span>
            <span className="text-[10px] font-bold tracking-widest bg-white/20 rounded px-1.5 py-0.5">
              ADMIN
            </span>
          </div>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs text-white/80 hover:text-white transition-colors"
          >
            <Store className="w-3.5 h-3.5" /> Lihat Toko
          </Link>
        </div>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {links.map(link => {
            const active = link.href === '/admin' ? pathname === '/admin' : pathname.startsWith(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'px-3 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
                  active
                    ? 'border-white text-white'
                    : 'border-transparent text-white/70 hover:text-white'
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
