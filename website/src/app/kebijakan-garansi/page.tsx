import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Kebijakan Garansi – ElektroMart',
  description: 'Informasi lengkap tentang garansi produk yang dijual di ElektroMart.',
}

const items = [
  { label: 'Smartphone & Tablet', duration: '1 tahun garansi resmi' },
  { label: 'Laptop & Komputer', duration: '1–2 tahun garansi resmi' },
  { label: 'TV & Monitor', duration: '1–3 tahun garansi resmi' },
  { label: 'Peralatan Rumah Tangga', duration: '1–2 tahun garansi resmi' },
  { label: 'Aksesoris & Periferal', duration: '6 bulan garansi toko' },
  { label: 'Audio & Headphone', duration: '1 tahun garansi resmi' },
]

export default function KebijakanGaransiPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Kebijakan Garansi</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">Kebijakan Garansi</h1>
      <p className="text-gray-500 text-sm mb-8">
        Semua produk di ElektroMart dijual dengan garansi resmi. Berikut rinciannya.
      </p>

      <div className="space-y-6 text-sm text-gray-600">
        <section>
          <h2 className="font-semibold text-gray-800 mb-3">Durasi Garansi per Kategori</h2>
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            {items.map((item, i) => (
              <div key={item.label} className={`flex items-center justify-between px-4 py-3 text-sm ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                <span className="text-gray-700">{item.label}</span>
                <span className="text-brand font-medium">{item.duration}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-semibold text-gray-800 mb-2">Yang Ditanggung Garansi</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Kerusakan akibat cacat produksi atau material.</li>
            <li>Kerusakan fungsi yang terjadi dalam kondisi pemakaian normal.</li>
            <li>Kerusakan yang tercakup dalam ketentuan garansi produsen.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-gray-800 mb-2">Yang Tidak Ditanggung Garansi</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Kerusakan akibat kelalaian atau penyalahgunaan pengguna.</li>
            <li>Kerusakan akibat bencana alam (banjir, petir, dll.).</li>
            <li>Produk yang sudah dimodifikasi atau dibuka oleh pihak tidak resmi.</li>
            <li>Kerusakan fisik seperti layar retak, baret, atau lecet.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-gray-800 mb-2">Cara Klaim Garansi</h2>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Hubungi layanan pelanggan ElektroMart dengan menyertakan bukti pembelian.</li>
            <li>Tim kami akan memverifikasi klaim dan mengarahkan ke service center resmi terdekat.</li>
            <li>Bawa produk beserta kartu garansi ke service center yang ditunjuk.</li>
          </ol>
        </section>
      </div>

      <div className="mt-8 bg-orange-50 border border-orange-100 rounded-lg p-5 text-sm text-gray-600">
        Ada pertanyaan tentang garansi?{' '}
        <Link href="/hubungi-kami" className="text-brand hover:underline font-medium">Hubungi kami</Link>.
      </div>
    </div>
  )
}
