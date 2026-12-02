import Link from 'next/link'
import { Truck, ShieldCheck, RefreshCw, Headphones } from 'lucide-react'

const promos = [
  { emoji: '📱', title: 'Smartphone', desc: 'Flash Sale Hari Ini', href: '/products?category=smartphones', color: 'bg-blue-50 border-blue-100' },
  { emoji: '💻', title: 'Laptop', desc: 'Gratis Tas Laptop', href: '/products?category=laptops', color: 'bg-purple-50 border-purple-100' },
  { emoji: '🎧', title: 'Audio', desc: 'Diskon s.d 40%', href: '/products?category=audio', color: 'bg-green-50 border-green-100' },
  { emoji: '⌚', title: 'Smart Watch', desc: 'Cicilan 0%', href: '/products?category=smart-watches', color: 'bg-orange-50 border-orange-100' },
]

const features = [
  { icon: Truck, label: 'Gratis Ongkir', sub: 'Min. pembelian 500rb', color: 'text-brand' },
  { icon: ShieldCheck, label: 'Garansi Resmi', sub: 'Semua produk bergaransi', color: 'text-green-500' },
  { icon: RefreshCw, label: 'Mudah Return', sub: '7 hari pengembalian', color: 'text-blue-500' },
  { icon: Headphones, label: 'Support 24/7', sub: 'Siap membantu kapanpun', color: 'text-purple-500' },
]

export default function PromoSection() {
  return (
    <>
      {/* Promo banners row */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
        {promos.map(p => (
          <Link key={p.title} href={p.href} className={`${p.color} border rounded-sm p-4 flex items-center gap-3 hover:shadow-md transition-shadow`}>
            <span className="text-3xl">{p.emoji}</span>
            <div>
              <p className="font-bold text-gray-800 text-sm">{p.title}</p>
              <p className="text-xs text-brand">{p.desc}</p>
            </div>
          </Link>
        ))}
      </section>

      {/* Feature row */}
      <section className="bg-white rounded-sm p-4 mb-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {features.map(f => (
            <div key={f.label} className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center flex-shrink-0">
                <f.icon className={`w-5 h-5 ${f.color}`} />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800">{f.label}</p>
                <p className="text-xs text-gray-400">{f.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
