import Link from 'next/link'
import { Smartphone, Laptop, Headphones, Watch, Package, Tv, Camera, Gamepad2 } from 'lucide-react'
import type { Category } from '@/types/database'

const icons: Record<string, React.ElementType> = {
  smartphones: Smartphone,
  laptops: Laptop,
  audio: Headphones,
  'smart-watches': Watch,
  accessories: Package,
  tv: Tv,
  camera: Camera,
  gaming: Gamepad2,
}

interface Props { categories: Category[] }

export default function CategoriesSection({ categories }: Props) {
  return (
    <section className="bg-white rounded-sm p-4 mb-3">
      <div className="section-header">
        <h2 className="text-base font-bold text-gray-800 uppercase tracking-wide relative pl-3 before:content-[''] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:bg-brand before:rounded">
          KATEGORI
        </h2>
        <Link href="/products" className="text-brand text-xs hover:underline">Lihat Semua</Link>
      </div>
      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2">
        {categories.map(cat => {
          const Icon = icons[cat.slug] ?? Package
          return (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="flex flex-col items-center gap-2 p-3 rounded hover:bg-orange-50 transition-colors group"
            >
              <div className="w-12 h-12 bg-orange-50 group-hover:bg-orange-100 rounded-full flex items-center justify-center transition-colors">
                <Icon className="w-6 h-6 text-brand" />
              </div>
              <span className="text-xs text-gray-600 text-center leading-tight">{cat.name}</span>
            </Link>
          )
        })}
        {/* Extra static categories */}
        {[
          { name: 'Flash Sale', href: '/?sale=1', icon: '⚡' },
          { name: 'Best Seller', href: '/products?sort=rating', icon: '🏆' },
        ].map(item => (
          <Link
            key={item.name}
            href={item.href}
            className="flex flex-col items-center gap-2 p-3 rounded hover:bg-orange-50 transition-colors group"
          >
            <div className="w-12 h-12 bg-orange-50 rounded-full flex items-center justify-center text-2xl">
              {item.icon}
            </div>
            <span className="text-xs text-gray-600 text-center leading-tight">{item.name}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
