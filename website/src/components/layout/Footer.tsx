import Link from 'next/link'
import Image from 'next/image'
import { Mail, Phone, MapPin, Instagram, Twitter, Facebook, Youtube, Download } from 'lucide-react'

const APK_GITHUB_URL = 'https://github.com/viransyahibzima-lgtm/ElektroMart/releases/latest/download/ElektroMart-release.apk'

const links: Record<string, { label: string; href: string }[]> = {
  'Tentang ElektroMart': [
    { label: 'Tentang Kami', href: '/tentang-kami' },
    { label: 'Karier', href: '/karier' },
    { label: 'Blog', href: '/blog' },
    { label: 'ElektroMart Poin', href: '/elektromart-poin' },
    { label: 'Kebijakan Privasi', href: '/kebijakan-privasi' },
  ],
  'Layanan Pelanggan': [
    { label: 'Pusat Bantuan', href: '/pusat-bantuan' },
    { label: 'Cara Belanja', href: '/cara-belanja' },
    { label: 'Pengembalian', href: '/pengembalian' },
    { label: 'Kebijakan Garansi', href: '/kebijakan-garansi' },
    { label: 'Hubungi Kami', href: '/hubungi-kami' },
  ],
  'Ikuti Kami': [
    { label: 'Facebook', href: '#' },
    { label: 'Instagram', href: '#' },
    { label: 'TikTok', href: '#' },
    { label: 'YouTube', href: '#' },
  ],
}

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-6">
      {/* Top section */}
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
          {Object.entries(links).map(([title, items]) => (
            <div key={title}>
              <h4 className="font-bold text-gray-800 text-sm mb-4 uppercase">{title}</h4>
              <ul className="space-y-2">
                {items.map(item => (
                  <li key={item.label}>
                    <Link href={item.href} className="text-gray-500 text-xs hover:text-brand transition-colors">{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Unduh Aplikasi */}
          <div>
            <h4 className="font-bold text-gray-800 text-sm mb-4 uppercase">Unduh Aplikasi</h4>
            <div className="flex flex-col gap-2">
              {/* Google Play */}
              <a
                href="#"
                className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 hover:border-brand hover:bg-brand/5 transition-colors group w-fit"
              >
                <svg className="w-5 h-5 text-gray-500 group-hover:text-brand" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3.18 23.76a2 2 0 0 0 2.08-.22l11.54-6.67-2.56-2.56L3.18 23.76zM.5 1.1A2 2 0 0 0 0 2.5v19a2 2 0 0 0 .5 1.4l.07.07 10.64-10.64v-.25L.57 1.03.5 1.1zM20.3 10.37l-2.93-1.69-2.87 2.87 2.87 2.87 2.95-1.7a2 2 0 0 0 0-3.35zM5.26.46 16.8 7.13l-2.56 2.56L5.26.46z"/>
                </svg>
                <div>
                  <p className="text-gray-400 text-[9px] leading-none">Tersedia di</p>
                  <p className="text-gray-700 text-xs font-semibold leading-tight">Google Play</p>
                </div>
              </a>

              {/* App Store */}
              <a
                href="#"
                className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 hover:border-brand hover:bg-brand/5 transition-colors group w-fit"
              >
                <svg className="w-5 h-5 text-gray-500 group-hover:text-brand" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                </svg>
                <div>
                  <p className="text-gray-400 text-[9px] leading-none">Download di</p>
                  <p className="text-gray-700 text-xs font-semibold leading-tight">App Store</p>
                </div>
              </a>

              {/* Direct APK */}
              <a
                href={APK_GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 hover:border-brand hover:bg-brand/5 transition-colors group w-fit"
              >
                <Download className="w-5 h-5 text-gray-500 group-hover:text-brand" />
                <div>
                  <p className="text-gray-400 text-[9px] leading-none">Unduh langsung</p>
                  <p className="text-gray-700 text-xs font-semibold leading-tight">APK Android</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Payment & cert logos */}
      <div className="border-t border-gray-100 py-4">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row flex-wrap items-start sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-400 font-medium">PEMBAYARAN:</span>
            {['VISA', 'MASTER', 'BCA', 'BNI', 'MANDIRI', 'GoPay', 'OVO'].map(p => (
              <span key={p} className="border border-gray-200 text-xs px-2 py-0.5 rounded text-gray-500">{p}</span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-400 font-medium">KURIR:</span>
            {['JNE', 'J&T', 'SiCepat', 'GoSend'].map(k => (
              <span key={k} className="border border-gray-200 text-xs px-2 py-0.5 rounded text-gray-500">{k}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom */}
      <div className="shopee-gradient py-3">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white">
            <span className="bg-white rounded p-0.5">
              <Image src="/logo.png" alt="Logo ElektroMart" width={26} height={26} className="w-6 h-6 object-contain" loading="eager" />
            </span>
            <span className="font-bold text-sm">ElektroMart</span>
          </div>
          <p className="text-white/70 text-xs text-center">
            &copy; {new Date().getFullYear()} ElektroMart. All rights reserved. | Toko Elektronik Terpercaya Indonesia
          </p>
          <div className="flex items-center gap-3">
            {[Facebook, Instagram, Twitter, Youtube].map((Icon, i) => (
              <a key={i} href="#" className="text-white/70 hover:text-white transition-colors">
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
