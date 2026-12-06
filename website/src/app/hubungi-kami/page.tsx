import type { Metadata } from 'next'
import Link from 'next/link'
import { Mail, Phone, MapPin, Clock } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Hubungi Kami – ElektroMart',
  description: 'Hubungi tim layanan pelanggan ElektroMart untuk bantuan dan pertanyaan.',
}

export default function HubungiKamiPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Hubungi Kami</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">Hubungi Kami</h1>
      <p className="text-gray-500 text-sm mb-8">
        Tim kami siap membantu kamu setiap hari. Pilih saluran yang paling nyaman untukmu.
      </p>

      <div className="grid sm:grid-cols-2 gap-4 mb-10">
        <div className="border border-gray-200 rounded-lg p-5 flex gap-4 items-start">
          <div className="shopee-gradient p-2 rounded-lg shrink-0">
            <Phone className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 mb-1">Telepon</p>
            <p className="text-xs text-gray-500">0800-1234-5678</p>
            <p className="text-xs text-gray-400 mt-0.5">Senin–Minggu, 08.00–21.00 WIB</p>
          </div>
        </div>

        <div className="border border-gray-200 rounded-lg p-5 flex gap-4 items-start">
          <div className="shopee-gradient p-2 rounded-lg shrink-0">
            <Mail className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 mb-1">Email</p>
            <a href="mailto:cs@elektromart.id" className="text-xs text-brand hover:underline">cs@elektromart.id</a>
            <p className="text-xs text-gray-400 mt-0.5">Respons dalam 1×24 jam kerja</p>
          </div>
        </div>

        <div className="border border-gray-200 rounded-lg p-5 flex gap-4 items-start">
          <div className="shopee-gradient p-2 rounded-lg shrink-0">
            <Clock className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 mb-1">Live Chat</p>
            <p className="text-xs text-gray-500">Tersedia di aplikasi ElektroMart</p>
            <p className="text-xs text-gray-400 mt-0.5">Senin–Jumat, 09.00–18.00 WIB</p>
          </div>
        </div>

        <div className="border border-gray-200 rounded-lg p-5 flex gap-4 items-start">
          <div className="shopee-gradient p-2 rounded-lg shrink-0">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 mb-1">Kantor Pusat</p>
            <p className="text-xs text-gray-500">Jl. Elektronik Raya No. 1</p>
            <p className="text-xs text-gray-400 mt-0.5">Jakarta Selatan, 12345</p>
          </div>
        </div>
      </div>

      <div className="border border-gray-200 rounded-lg p-6">
        <h2 className="text-base font-semibold text-gray-800 mb-4">Kirim Pesan</h2>
        <form className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-600 font-medium mb-1 block">Nama Lengkap</label>
              <input
                type="text"
                placeholder="Nama kamu"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-gray-600 font-medium mb-1 block">Email</label>
              <input
                type="email"
                placeholder="email@kamu.com"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand transition-colors"
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-600 font-medium mb-1 block">Topik</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand transition-colors bg-white">
              <option>Pilih topik...</option>
              <option>Pesanan & Pengiriman</option>
              <option>Pembayaran</option>
              <option>Pengembalian & Refund</option>
              <option>Garansi Produk</option>
              <option>Akun</option>
              <option>Lainnya</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-600 font-medium mb-1 block">Pesan</label>
            <textarea
              rows={4}
              placeholder="Ceritakan masalah atau pertanyaanmu..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand transition-colors resize-none"
            />
          </div>
          <button
            type="submit"
            className="shopee-gradient text-white text-sm font-semibold px-6 py-2.5 rounded-lg hover:opacity-90 transition-opacity"
          >
            Kirim Pesan
          </button>
        </form>
      </div>
    </div>
  )
}
