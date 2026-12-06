import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Pusat Bantuan – ElektroMart',
  description: 'Temukan jawaban atas pertanyaan Anda seputar belanja di ElektroMart.',
}

const faqs = [
  {
    q: 'Bagaimana cara melacak pesanan saya?',
    a: 'Buka halaman Akun > Pesanan Saya, lalu klik pesanan yang ingin dilacak. Kamu akan melihat status pengiriman terkini beserta nomor resi.',
  },
  {
    q: 'Berapa lama pengiriman sampai?',
    a: 'Estimasi pengiriman bergantung pada kurir dan lokasi tujuan. JNE dan J&T biasanya 2–5 hari kerja, SiCepat 1–3 hari kerja untuk Jawa.',
  },
  {
    q: 'Apakah semua produk bergaransi resmi?',
    a: 'Ya, semua produk yang dijual ElektroMart adalah produk original dengan garansi resmi dari distributor atau produsen.',
  },
  {
    q: 'Bagaimana cara mengubah alamat pengiriman?',
    a: 'Kamu bisa mengubah alamat pengiriman di halaman Akun > Alamat Saya sebelum pesanan diproses. Setelah pesanan diproses, alamat tidak dapat diubah.',
  },
  {
    q: 'Metode pembayaran apa saja yang tersedia?',
    a: 'ElektroMart menerima pembayaran via kartu kredit/debit (Visa, Mastercard), transfer bank (BCA, BNI, Mandiri), dan dompet digital (GoPay, OVO).',
  },
  {
    q: 'Bagaimana jika produk yang saya terima rusak?',
    a: 'Ajukan komplain dalam 2×24 jam setelah produk diterima melalui Akun > Pesanan Saya > Ajukan Keluhan. Tim kami akan membantu proses pengembalian atau penggantian.',
  },
]

export default function PusatBantuanPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Pusat Bantuan</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">Pusat Bantuan</h1>
      <p className="text-gray-500 text-sm mb-8">Pertanyaan yang sering ditanyakan pelanggan kami.</p>

      <div className="space-y-4">
        {faqs.map((faq, i) => (
          <details key={i} className="border border-gray-200 rounded-lg group">
            <summary className="cursor-pointer px-5 py-4 text-sm font-medium text-gray-800 flex items-center justify-between list-none select-none">
              {faq.q}
              <span className="text-gray-400 group-open:rotate-180 transition-transform text-lg leading-none">↓</span>
            </summary>
            <p className="px-5 pb-4 text-sm text-gray-600 leading-relaxed">{faq.a}</p>
          </details>
        ))}
      </div>

      <div className="mt-8 bg-orange-50 border border-orange-100 rounded-lg p-5 text-sm text-gray-600">
        Tidak menemukan jawaban? Hubungi tim kami di{' '}
        <Link href="/hubungi-kami" className="text-brand hover:underline font-medium">halaman Hubungi Kami</Link>.
      </div>
    </div>
  )
}
