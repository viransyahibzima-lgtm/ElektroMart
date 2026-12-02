import Link from 'next/link'
import Image from 'next/image'
import { mediaSrc } from '@/lib/media'

export interface HeroBanner {
  tag: string
  title: string
  subtitle: string
  cta: string
  href: string
  image: string
}

export default function HeroSection({ banner }: { banner: HeroBanner }) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-gray-900 via-slate-800 to-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center min-h-[280px] sm:min-h-[340px] py-8 relative">
          <div className="flex-1 z-10">
            {banner.tag && (
              <span className="inline-block bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded mb-4 uppercase tracking-wide">
                {banner.tag}
              </span>
            )}
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white mb-3 leading-tight">
              {banner.title}
            </h1>
            <p className="text-sm sm:text-base text-white/70 mb-6 max-w-xs">
              {banner.subtitle}
            </p>
            {banner.cta && (
              <Link
                href={banner.href || '/products'}
                className="inline-block bg-brand hover:bg-brand-dark text-white font-bold px-6 py-3 rounded-sm text-sm transition-colors shadow-lg"
              >
                {banner.cta}
              </Link>
            )}
          </div>

          <div className="hidden sm:block absolute right-0 bottom-0 w-64 lg:w-96 h-full">
            <Image
              src={mediaSrc(banner.image)}
              alt={banner.title}
              fill
              className="object-contain object-right-bottom"
              unoptimized
            />
          </div>
        </div>
      </div>
    </div>
  )
}
