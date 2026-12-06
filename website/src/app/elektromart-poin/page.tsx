import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'ElektroMart Poin – ElektroMart',
  description: 'Kumpulkan poin dari setiap transaksi dan tukarkan dengan diskon atau hadiah menarik.',
}

const tiers = [
  { name: 'Silver', min: 0, max: 999, color: 'bg-gray-100 text-gray-600 border-gray-300', benefit: 'Dapatkan 1 poin per Rp 10.000 pembelian' },
  { name: 'Gold', min: 1000, max: 4999, color: 'bg-yellow-50 text-yellow-700 border-yellow-300', benefit: 'Dapatkan 1.5 poin per Rp 10.000 + gratis ongkir 2x/bulan' },
  { name: 'Platinum', min: 5000, max: null, color: 'bg-orange-50 text-brand border-orange-300', benefit: 'Dapatkan 2 poin per Rp 10.000 + akses flash sale eksklusif' },
]

export default function ElektroMartPoinPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">ElektroMart Poin</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">ElektroMart Poin</h1>
      <p className="text-gray-500 text-sm mb-8">
        Kumpulkan poin dari setiap pembelian dan nikmati berbagai keuntungan eksklusif.
      </p>

      <h2 className="text-base font-semibold text-gray-700 mb-4">Cara Mendapatkan Poin</h2>
      <div className="bg-orange-50 border border-orange-100 rounded-lg p-5 mb-8 space-y-2 text-sm text-gray-600">
        <p>✓ Setiap pembelian produk memberikan poin sesuai tier kamu.</p>
        <p>✓ Poin dikreditkan setelah pesanan selesai diterima.</p>
        <p>✓ Poin berlaku selama 12 bulan sejak tanggal penerbitan.</p>
        <p>✓ Tukarkan poin kamu dengan voucher diskon di halaman akun.</p>
      </div>

      <h2 className="text-base font-semibold text-gray-700 mb-4">Tingkatan Member</h2>
      <div className="space-y-3">
        {tiers.map((tier) => (
          <div key={tier.name} className={`border rounded-lg p-4 ${tier.color}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm">{tier.name}</span>
              <span className="text-xs">
                {tier.max ? `${tier.min.toLocaleString()} – ${tier.max.toLocaleString()} poin` : `${tier.min.toLocaleString()}+ poin`}
              </span>
            </div>
            <p className="text-xs">{tier.benefit}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link href="/auth/register" className="inline-block shopee-gradient text-white text-sm font-semibold px-8 py-3 rounded-lg hover:opacity-90 transition-opacity">
          Daftar & Mulai Kumpulkan Poin
        </Link>
      </div>
    </div>
  )
}
