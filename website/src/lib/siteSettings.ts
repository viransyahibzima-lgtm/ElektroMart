import type { SupabaseClient } from '@supabase/supabase-js'

export const DEFAULT_SETTINGS: Record<string, string> = {
  hero_tag: 'BARU',
  hero_title: 'iPhone 15 Pro Max',
  hero_subtitle: 'Titanium. So strong. So light. So Pro.',
  hero_cta: 'Beli Sekarang',
  hero_href: '/products',
  hero_image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600',
  flash_title: 'Diskon Hingga 30% Off!',
  flash_subtitle: 'Elektronik pilihan dengan harga terbaik, buruan sebelum kehabisan.',
  bottom_title: 'Daftar Sekarang & Dapatkan Voucher',
  bottom_subtitle: 'Diskon Rp 50.000 untuk pembelian pertamamu',
  bottom_cta: 'Daftar Gratis',
}

export async function getSiteSettings(supabase: SupabaseClient): Promise<Record<string, string>> {
  const { data } = await supabase.from('site_settings').select('key, value')
  const settings = { ...DEFAULT_SETTINGS }
  ;(data ?? []).forEach(row => {
    if (row.key && row.value != null) settings[row.key] = row.value
  })
  return settings
}
