import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Cara Belanja – ElektroMart',
  description: 'Panduan langkah demi langkah cara berbelanja di ElektroMart.',
}

const steps = [
  {
    no: '01',
    title: 'Temukan Produk',
    desc: 'Cari produk menggunakan kolom pencarian atau telusuri kategori yang tersedia. Gunakan filter harga dan merek untuk mempersempit pilihan.',
  },
  {
    no: '02',
    title: 'Tambah ke Keranjang',
    desc: 'Klik tombol "Tambah ke Keranjang" pada halaman produk. Kamu bisa melanjutkan belanja atau langsung menuju ke checkout.',
  },
  {
    no: '03',
    title: 'Isi Data Pengiriman',
    desc: 'Masuk ke akun ElektroMart-mu, lalu pilih alamat pengiriman. Jika belum punya akun, daftar terlebih dahulu — gratis dan cepat!',
  },
  {
    no: '04',
    title: 'Pilih Metode Pengiriman',
    desc: 'Pilih kurir dan layanan pengiriman yang sesuai. Estimasi waktu dan ongkos kirim ditampilkan secara otomatis.',
  },
  {
    no: '05',
    title: 'Bayar',
    desc: 'Pilih metode pembayaran favoritmu — kartu kredit/debit, transfer bank, atau dompet digital. Semua transaksi terenkripsi dan aman.',
  },
  {
    no: '06',
    title: 'Terima Pesanan',
    desc: 'Pesanan dikemas dan dikirim setelah pembayaran dikonfirmasi. Pantau status pengiriman real-time di halaman Pesanan Saya.',
  },
]

export default function CaraBelanjaPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Cara Belanja</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">Cara Belanja di ElektroMart</h1>
      <p className="text-gray-500 text-sm mb-8">Belanja elektronik jadi mudah dalam 6 langkah sederhana.</p>

      <div className="space-y-5">
        {steps.map((step) => (
          <div key={step.no} className="flex gap-4 items-start">
            <div className="shopee-gradient text-white font-bold text-sm w-10 h-10 rounded-full flex items-center justify-center shrink-0">
              {step.no}
            </div>
            <div>
              <p className="font-semibold text-gray-800 text-sm mb-1">{step.title}</p>
              <p className="text-xs text-gray-500 leading-relaxed">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link href="/products" className="inline-block shopee-gradient text-white text-sm font-semibold px-8 py-3 rounded-lg hover:opacity-90 transition-opacity">
          Mulai Belanja Sekarang
        </Link>
      </div>
    </div>
  )
}
