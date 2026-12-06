import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Karier – ElektroMart',
  description: 'Bergabunglah bersama tim ElektroMart dan wujudkan karier terbaikmu.',
}

const openings = [
  { title: 'Frontend Developer', dept: 'Engineering', type: 'Full-time', location: 'Jakarta' },
  { title: 'UI/UX Designer', dept: 'Product', type: 'Full-time', location: 'Remote' },
  { title: 'Digital Marketing Specialist', dept: 'Marketing', type: 'Full-time', location: 'Jakarta' },
  { title: 'Customer Service Representative', dept: 'Layanan Pelanggan', type: 'Full-time', location: 'Surabaya' },
]

export default function KarierPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <nav className="text-xs text-gray-400 mb-6">
        <Link href="/" className="hover:text-brand">Beranda</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-600">Karier</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-800 mb-2">Karier di ElektroMart</h1>
      <p className="text-gray-500 text-sm mb-8">
        Bergabunglah dengan tim kami dan bangun masa depan belanja elektronik Indonesia.
      </p>

      <h2 className="text-base font-semibold text-gray-700 mb-4">Posisi Terbuka</h2>
      <div className="space-y-3">
        {openings.map((job) => (
          <div key={job.title} className="border border-gray-200 rounded-lg p-4 hover:border-brand transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-gray-800 text-sm">{job.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{job.dept} · {job.location}</p>
              </div>
              <span className="text-xs border border-brand text-brand px-2 py-0.5 rounded-full whitespace-nowrap">
                {job.type}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-orange-50 border border-orange-100 rounded-lg p-5">
        <p className="text-sm font-semibold text-gray-800 mb-1">Tidak menemukan posisi yang sesuai?</p>
        <p className="text-xs text-gray-500">
          Kirimkan CV kamu ke{' '}
          <a href="mailto:karier@elektromart.id" className="text-brand hover:underline">
            karier@elektromart.id
          </a>{' '}
          dan kami akan menghubungimu jika ada posisi yang cocok.
        </p>
      </div>
    </div>
  )
}
