'use client'

import { usePathname } from 'next/navigation'
import Navbar from './Navbar'
import MobileBottomNav from './MobileBottomNav'

export default function NavbarWrapper() {
  const pathname = usePathname()
  if (pathname?.startsWith('/admin')) return null

  return (
    <>
      <Navbar />
      <MobileBottomNav />
    </>
  )
}
