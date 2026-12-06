import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Kebijakan Privasi – ElektroMart',
  description: 'Pelajari bagaimana ElektroMart mengumpulkan, menggunakan, dan melindungi data pribadi Anda.',
}

const sections = [
  {
    title: '1. Informasi yang Kami Kumpulkan',
    content:
      'Kami mengumpulkan informasi yang Anda berikan secara langsung, seperti nama, alamat email, nomor telepon, dan alamat pengiriman saat Anda mendaftar atau melakukan pembelian. Kami juga mengumpulkan data penggunaan secara otomatis untuk meningkatkan layanan kami.',
  },
  {
    title: '2. Penggunaan Informasi',
    content:
      'Informasi Anda digunakan untuk memproses pesanan, mengirimkan konfirmasi transaksi, memberikan layanan pelanggan, mengirimkan penawaran yang relevan (dengan persetujuan Anda), serta meningkatkan platform ElektroMart.',
  },
  {
    title: '3. Berbagi Informasi',
    content:
      'Kami tidak menjual data pribadi Anda kepada pihak ketiga. Kami hanya membagikan informasi yang diperlukan kepada mitra pengiriman dan pemrosesan pembayaran untuk memenuhi pesanan Anda.',
  },
  {
    title: '4. Keamanan Data',
    content:
      'Kami menerapkan langkah-langkah keamanan teknis dan organisasional yang sesuai untuk melindungi data pribadi Anda dari akses tidak sah, pengungkapan, atau perusakan.',
  },
  {
    title: '5. Hak Anda',
    content:
      'Anda berhak mengakses, memperbarui, atau menghapus data pribadi Anda kapan saja. Hubungi kami di privasi@elektromart.id untuk mengajukan permintaan terkait data Anda.',
  },
  {
    title: '6. Perubahan Kebijakan',
    content:
      'Kebijakan ini dapat diperbarui sewaktu-waktu. Perubahan signifikan akan kami informasikan melalui email atau notifikasi di platform. Tanggal pembaruan terakhir: 1 Januari 2025.',
  },
]

export default function KebijakanPrivasiPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Kebijakan Privasi</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">Kebijakan Privasi</h1>
      <p className="text-xs text-gray-400 mb-8">Terakhir diperbarui: 1 Januari 2025</p>

      <div className="space-y-6">
        {sections.map((section) => (
          <div key={section.title}>
            <h2 className="text-sm font-semibold text-gray-800 mb-2">{section.title}</h2>
            <p className="text-sm text-gray-600 leading-relaxed">{section.content}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 border-t border-gray-100 pt-6 text-xs text-gray-400">
        Pertanyaan seputar kebijakan privasi? Hubungi kami di{' '}
        <a href="mailto:privasi@elektromart.id" className="text-brand hover:underline">privasi@elektromart.id</a>.
      </div>
    </div>
  )
}
