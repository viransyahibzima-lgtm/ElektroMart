import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Blog – ElektroMart',
  description: 'Tips, ulasan, dan berita terbaru seputar dunia elektronik dari ElektroMart.',
}

const posts = [
  {
    title: '5 Laptop Terbaik untuk Kerja Remote di 2025',
    excerpt: 'Pilihan laptop yang ringan, bertenaga, dan tahan baterai untuk mendukung produktivitas kerja dari mana saja.',
    date: '12 Jan 2025',
    category: 'Laptop',
  },
  {
    title: 'Tips Merawat Smartphone agar Awet Bertahun-tahun',
    excerpt: 'Ikuti panduan sederhana ini untuk menjaga performa dan tampilan smartphone kamu tetap prima.',
    date: '5 Jan 2025',
    category: 'Smartphone',
  },
  {
    title: 'Perbedaan TV OLED vs QLED: Mana yang Lebih Baik?',
    excerpt: 'Panduan lengkap memilih teknologi layar TV yang tepat sesuai kebutuhan dan budget kamu.',
    date: '28 Des 2024',
    category: 'TV & Hiburan',
  },
  {
    title: 'Rekomendasi Headphone Wireless Terbaik 2025',
    excerpt: 'Dari yang murah hingga premium, inilah pilihan headphone wireless terbaik yang bisa kamu beli sekarang.',
    date: '20 Des 2024',
    category: 'Audio',
  },
]

export default function BlogPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Blog</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">Blog ElektroMart</h1>
      <p className="text-gray-500 text-sm mb-8">Tips, ulasan, dan berita terbaru seputar dunia elektronik.</p>

      <div className="space-y-4">
        {posts.map((post) => (
          <article key={post.title} className="border border-gray-200 rounded-lg p-5 hover:border-brand transition-colors cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs bg-orange-50 text-brand px-2 py-0.5 rounded-full">{post.category}</span>
              <span className="text-xs text-gray-400">{post.date}</span>
            </div>
            <h2 className="text-sm font-semibold text-gray-800 mb-1">{post.title}</h2>
            <p className="text-xs text-gray-500 leading-relaxed">{post.excerpt}</p>
            <span className="inline-block mt-3 text-xs text-brand font-medium hover:underline">
              Baca selengkapnya →
            </span>
          </article>
        ))}
      </div>
    </div>
  )
}
