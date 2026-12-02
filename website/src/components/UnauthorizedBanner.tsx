'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'

export default function UnauthorizedBanner() {
  const searchParams = useSearchParams()

  if (searchParams.get('error') !== 'unauthorized') return null

  return (
    <div className="bg-red-50 border-b border-red-200">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 text-sm text-red-700">
        <ShieldAlert className="w-5 h-5 flex-shrink-0" />
        <p className="flex-1">
          Akses ditolak. Halaman tersebut hanya dapat dibuka oleh admin.
        </p>
        <Link
          href="/auth/login"
          className="text-red-700 font-semibold underline whitespace-nowrap"
        >
          Masuk akun lain
        </Link>
      </div>
    </div>
  )
}
