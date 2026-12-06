import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Tentang Kami – ElektroMart',
  description: 'Pelajari lebih lanjut tentang ElektroMart, toko elektronik terpercaya di Indonesia.',
}

export default function TentangKamiPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Tentang Kami</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-6">Tentang Kami</h1>

      <div className="prose prose-sm max-w-none text-gray-600 space-y-4">
        <p>
          ElektroMart adalah platform e-commerce elektronik terpercaya di Indonesia yang menyediakan
          berbagai produk elektronik berkualitas, mulai dari smartphone, laptop, peralatan rumah tangga,
          hingga aksesori digital.
        </p>
        <p>
          Didirikan dengan visi menjadi toko elektronik online terdepan, ElektroMart berkomitmen
          memberikan pengalaman belanja yang mudah, aman, dan menyenangkan bagi seluruh pelanggan
          di seluruh Indonesia.
        </p>
        <h2 className="text-lg font-semibold text-gray-800 mt-6">Visi Kami</h2>
        <p>
          Menjadi pilihan utama masyarakat Indonesia dalam berbelanja produk elektronik secara online
          dengan harga terbaik, produk terjamin, dan layanan pelanggan yang unggul.
        </p>
        <h2 className="text-lg font-semibold text-gray-800 mt-6">Misi Kami</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Menyediakan produk elektronik original dan bergaransi resmi.</li>
          <li>Memberikan harga yang kompetitif dan transparan.</li>
          <li>Menghadirkan pengalaman belanja yang mudah dan aman.</li>
          <li>Memberikan layanan pelanggan yang responsif dan profesional.</li>
        </ul>
      </div>
    </div>
  )
}
