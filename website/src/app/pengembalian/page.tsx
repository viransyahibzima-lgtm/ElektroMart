import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Pengembalian – ElektroMart',
  description: 'Panduan lengkap kebijakan pengembalian barang di ElektroMart.',
}

export default function PengembalianPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Pengembalian</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">Kebijakan Pengembalian</h1>
      <p className="text-gray-500 text-sm mb-8">
        Kami ingin kamu puas dengan setiap pembelian. Jika ada masalah, kami siap membantu.
      </p>

      <div className="space-y-6 text-sm text-gray-600">
        <section>
          <h2 className="font-semibold text-gray-800 mb-2">Syarat Pengembalian</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Pengajuan dilakukan maksimal 2×24 jam setelah produk diterima.</li>
            <li>Produk dalam kondisi asli, belum digunakan, dan kemasan lengkap.</li>
            <li>Disertai foto atau video bukti kerusakan/ketidaksesuaian.</li>
            <li>Nota pembelian atau bukti transaksi masih tersedia.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-gray-800 mb-2">Alasan yang Diterima</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Produk rusak atau cacat saat tiba.</li>
            <li>Produk tidak sesuai deskripsi atau gambar di toko.</li>
            <li>Produk yang diterima berbeda dari yang dipesan.</li>
            <li>Produk tidak berfungsi saat pertama kali digunakan.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-gray-800 mb-2">Cara Mengajukan Pengembalian</h2>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Masuk ke akun ElektroMart kamu.</li>
            <li>Buka Pesanan Saya dan pilih pesanan yang bermasalah.</li>
            <li>Klik &ldquo;Ajukan Keluhan&rdquo; dan isi formulir pengembalian.</li>
            <li>Unggah foto/video bukti.</li>
            <li>Tim kami akan merespons dalam 1×24 jam kerja.</li>
          </ol>
        </section>

        <section>
          <h2 className="font-semibold text-gray-800 mb-2">Proses Pengembalian Dana</h2>
          <p>
            Setelah pengembalian disetujui dan produk diterima gudang kami, refund akan diproses dalam
            3–5 hari kerja ke metode pembayaran asal.
          </p>
        </section>
      </div>

      <div className="mt-8 bg-orange-50 border border-orange-100 rounded-lg p-5 text-sm text-gray-600">
        Butuh bantuan lebih lanjut?{' '}
        <Link href="/hubungi-kami" className="text-brand hover:underline font-medium">Hubungi tim kami</Link>.
      </div>
    </div>
  )
}
