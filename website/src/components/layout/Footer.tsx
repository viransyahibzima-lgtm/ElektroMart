import Link from 'next/link'
import Image from 'next/image'
import { Mail, Phone, MapPin, Instagram, Twitter, Facebook, Youtube } from 'lucide-react'

const links = {
  'Tentang ElektroMart': ['Tentang Kami', 'Karier', 'Blog', 'ElektroMart Poin', 'Kebijakan Privasi'],
  'Layanan Pelanggan': ['Pusat Bantuan', 'Cara Belanja', 'Pengembalian', 'Kebijakan Garansi', 'Hubungi Kami'],
  'Ikuti Kami': ['Facebook', 'Instagram', 'TikTok', 'YouTube'],
  'Unduh Aplikasi': ['App Store', 'Google Play'],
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
                  <li key={item}>
                    <a href="#" className="text-gray-500 text-xs hover:text-brand transition-colors">{item}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Payment & cert logos */}
      <div className="border-t border-gray-100 py-4">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 font-medium">PEMBAYARAN:</span>
            {['VISA', 'MASTER', 'BCA', 'BNI', 'MANDIRI', 'GoPay', 'OVO'].map(p => (
              <span key={p} className="border border-gray-200 text-xs px-2 py-0.5 rounded text-gray-500">{p}</span>
            ))}
          </div>
          <div className="flex items-center gap-2">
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
