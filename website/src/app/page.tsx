import { createClient } from '@/lib/supabase/server'
import { getSiteSettings } from '@/lib/siteSettings'
import HeroSection from '@/components/home/HeroSection'
import CategoriesSection from '@/components/home/CategoriesSection'
import FlashSale from '@/components/home/FlashSale'
import FeaturedProducts from '@/components/home/FeaturedProducts'
import PromoSection from '@/components/home/PromoSection'
import type { Category, Product } from '@/types/database'

export default async function HomePage() {
  const supabase = createClient()

  const [{ data: featuredProducts }, { data: categories }, { data: saleProducts }, settings] = await Promise.all([
    supabase
      .from('products')
      .select('*, category:categories(*)')
      .eq('is_active', true)
      .order('review_count', { ascending: false })
      .limit(12),
    supabase.from('categories').select('*').order('name'),
    supabase
      .from('products')
      .select('*, category:categories(*)')
      .eq('is_active', true)
      .not('original_price', 'is', null)
      .limit(8),
    getSiteSettings(supabase),
  ])

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 py-3">
      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-3">
        {/* Sidebar categories */}
        <aside className="hidden lg:block">
          <div className="bg-white rounded-sm py-2 sticky top-20">
            <p className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wide border-b">Kategori</p>
            {(categories as Category[] ?? []).map(cat => (
              <a
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="flex items-center px-4 py-2.5 text-sm text-gray-700 hover:text-brand hover:bg-orange-50 transition-colors"
              >
                {cat.name}
              </a>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <main>
          <HeroSection
            banner={{
              tag: settings.hero_tag,
              title: settings.hero_title,
              subtitle: settings.hero_subtitle,
              cta: settings.hero_cta,
              href: settings.hero_href,
              image: settings.hero_image,
            }}
          />
          <div className="mt-3">
            <CategoriesSection categories={(categories as Category[]) ?? []} />
          </div>
          <PromoSection />
          <FlashSale products={(saleProducts as Product[]) ?? []} />
          <FeaturedProducts products={(featuredProducts as Product[]) ?? []} />

          {/* Bottom promo banner */}
          <div className="shopee-gradient rounded-sm p-6 text-center text-white mt-3">
            <p className="text-2xl font-extrabold mb-1">{settings.bottom_title}</p>
            <p className="text-white/80 mb-4 text-sm">{settings.bottom_subtitle}</p>
            <a href="/auth/register" className="inline-block bg-white text-brand font-bold px-8 py-3 rounded-sm hover:bg-gray-100 transition-colors">
              {settings.bottom_cta}
            </a>
          </div>
        </main>
      </div>
    </div>
  )
}
