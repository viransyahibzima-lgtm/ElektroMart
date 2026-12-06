'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ShoppingCart, Search, User, Menu, X, Bell, MapPin, LogOut, Package, Settings } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '@/stores/authStore'
import { useCartStore } from '@/stores/cartStore'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

type NavCategory = { name: string; slug: string }
const fallbackCategories: NavCategory[] = [
  { name: 'Smartphone', slug: 'smartphones' },
  { name: 'Laptop', slug: 'laptops' },
  { name: 'Audio', slug: 'audio' },
  { name: 'Smart Watch', slug: 'smart-watches' },
  { name: 'Aksesori', slug: 'accessories' },
]

export default function Navbar() {
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [unread, setUnread] = useState(0)
  const [mounted, setMounted] = useState(false)
  const [categories, setCategories] = useState<NavCategory[]>(fallbackCategories)
  const router = useRouter()
  const { user, profile, signOut } = useAuthStore()
  const totalItems = useCartStore(s => s.totalItems())
  const loadCart = useCartStore(s => s.loadCart)
  const cartCount = mounted ? totalItems : 0

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('categories')
      .select('name, slug')
      .order('name')
      .then(({ data }) => {
        if (data && data.length > 0) setCategories(data as NavCategory[])
      })
  }, [])

  // Sinkron berkala: badge notifikasi + isi keranjang dari akun yang sama
  useEffect(() => {
    if (!user) {
      setUnread(0)
      return
    }
    const supabase = createClient()
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
        .then(({ count }) => setUnread(count ?? 0))
      loadCart(user.id, { silent: true })
    }
    refresh()
    const onFocus = () => refresh()
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    const t = setInterval(refresh, 30000)
    return () => {
      clearInterval(t)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [user, loadCart])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/products?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    toast.success('Berhasil keluar')
    setUserMenuOpen(false)
    router.push('/')
  }

  return (
    <header className="sticky top-0 z-50">
      {/* Top bar */}
      <div className="shopee-gradient text-white">
        <div className="max-w-7xl mx-auto px-4">
          {/* Upper row - links */}
          <div className="hidden md:flex items-center justify-between text-xs py-1 border-b border-white/20">
            <div className="flex items-center gap-4">
              <Link href="/account/notifications" className="flex items-center gap-1 hover:text-white/80">
                <Bell className="w-3 h-3" /> Notifikasi
                {unread > 0 && (
                  <span className="bg-yellow-400 text-gray-900 text-[10px] font-bold rounded-full px-1.5 leading-4">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </Link>
              <span className="flex items-center gap-1 hover:text-white/80 cursor-pointer">
                <MapPin className="w-3 h-3" /> Jual di ElektroMart
              </span>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <Link href="/account" className="text-white/90 hover:text-white">
                    {profile?.full_name ?? user.email}
                  </Link>
                  <Link href="/account/addresses" className="flex items-center gap-1 hover:text-white/80">
                    <MapPin className="w-3 h-3" /> Alamat
                  </Link>
                  {profile?.role === 'admin' && (
                    <Link href="/admin" className="flex items-center gap-1 hover:text-white/80 font-semibold">
                      <Settings className="w-3 h-3" /> Admin
                    </Link>
                  )}
                  <span className="text-white/40">|</span>
                  <button onClick={handleSignOut} className="hover:text-white/80">Keluar</button>
                </>
              ) : (
                <>
                  <Link href="/auth/register" className="hover:text-white/80">Daftar</Link>
                  <span className="text-white/40">|</span>
                  <Link href="/auth/login" className="hover:text-white/80">Masuk</Link>
                </>
              )}
            </div>
          </div>

          {/* Main navbar row */}
          <div className="flex items-center gap-3 py-2.5">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 flex-shrink-0">
              <div className="relative w-9 h-9 md:w-12 md:h-12">
                <Image src="/logo.png" alt="Logo ElektroMart" fill className="object-contain" priority />
              </div>
              <span className="font-bold text-base md:text-xl text-white hidden sm:block">ElektroMart</span>
            </Link>

            {/* Search — desktop only */}
            <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-2xl">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Cari produk, brand, dan kategori..."
                className="flex-1 px-4 py-2 text-gray-700 text-sm focus:outline-none rounded-l-full bg-white/95 placeholder:text-gray-400"
              />
              <button type="submit" className="bg-brand-light hover:bg-brand-dark px-4 py-2 rounded-r-full transition-colors">
                <Search className="w-4 h-4 text-white" />
              </button>
            </form>

            {/* Cart */}
            <Link href="/cart" className="relative flex flex-col items-center text-white hover:text-white/80 transition-colors ml-auto md:ml-0">
              <ShoppingCart className="w-6 h-6" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-yellow-400 text-gray-900 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                  {cartCount > 99 ? '99' : cartCount}
                </span>
              )}
              <span className="text-xs hidden md:block mt-0.5">Keranjang</span>
            </Link>

            {/* User menu mobile */}
            <div className="md:hidden">
              {user ? (
                <div className="relative">
                  <button onClick={() => setUserMenuOpen(!userMenuOpen)} className="text-white">
                    <User className="w-6 h-6" />
                  </button>
                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.95 }}
                        className="absolute right-0 top-full mt-2 w-44 bg-white rounded shadow-xl border border-gray-100 overflow-hidden"
                      >
                        <Link href="/account" className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setUserMenuOpen(false)}>
                          <Package className="w-4 h-4" /> Pesanan
                        </Link>
                        <Link href="/account/notifications" className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setUserMenuOpen(false)}>
                          <Bell className="w-4 h-4" /> Notifikasi
                        </Link>
                        <Link href="/account/addresses" className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setUserMenuOpen(false)}>
                          <MapPin className="w-4 h-4" /> Alamat
                        </Link>
                        {profile?.role === 'admin' && (
                          <Link href="/admin" className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setUserMenuOpen(false)}>
                            <Settings className="w-4 h-4" /> Admin
                          </Link>
                        )}
                        <button onClick={handleSignOut} className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-500 hover:bg-red-50">
                          <LogOut className="w-4 h-4" /> Keluar
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link href="/auth/login" className="text-white text-xs font-semibold bg-white/20 px-3 py-1.5 rounded">
                  Masuk
                </Link>
              )}
            </div>

            {/* Hamburger - mobile only, paling kanan */}
            <button
              className="md:hidden text-white flex-shrink-0"
              onClick={() => setMobileOpen(v => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Search bar — mobile only, baris kedua */}
          <form onSubmit={handleSearch} className="md:hidden flex pb-2.5">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cari produk, brand..."
              className="flex-1 px-3 py-2 text-gray-700 text-sm focus:outline-none rounded-l-full bg-white/95 placeholder:text-gray-400"
            />
            <button type="submit" className="bg-brand-light hover:bg-brand-dark px-3 py-2 rounded-r-full transition-colors">
              <Search className="w-4 h-4 text-white" />
            </button>
          </form>

          {/* Category nav */}
          <div className="hidden md:flex items-center gap-6 pb-2 text-xs text-white/90">
            {categories.map(cat => (
              <Link
                key={cat.slug}
                href={`/products?category=${cat.slug}`}
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden bg-white border-b shadow-md overflow-hidden"
          >
            <div className="px-4 py-3 space-y-1">
              {categories.map(cat => (
                <Link
                  key={cat.slug}
                  href={`/products?category=${cat.slug}`}
                  className="block py-2 text-sm text-gray-700 hover:text-brand border-b border-gray-100"
                  onClick={() => setMobileOpen(false)}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
