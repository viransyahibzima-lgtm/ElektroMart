export const PROVINCES = [
  'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi',
  'Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Bengkulu', 'Lampung',
  'DKI Jakarta', 'Jawa Barat', 'Banten', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur',
  'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur',
  'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara',
  'Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara',
  'Maluku', 'Maluku Utara',
  'Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan',
]

const CITY_HINTS: [string, string][] = [
  // Jawa Timur
  ...['surabaya', 'malang', 'sidoarjo', 'gresik', 'mojokerto', 'jember', 'kediri', 'madiun', 'blitar',
    'banyuwangi', 'tuban', 'lamongan', 'bojonegoro', 'probolinggo', 'pasuruan', 'jombang', 'nganjuk',
    'tulungagung', 'trenggalek', 'pacitan', 'ponorogo', 'magetan', 'ngawi', 'situbondo', 'bondowoso',
    'bangkalan', 'sampang', 'pamekasan', 'sumenep', 'batu']
    .map(c => [c, 'Jawa Timur'] as [string, string]),
  // Jawa Tengah
  ...['semarang', 'solo', 'surakarta', 'magelang', 'salatiga', 'pekalongan', 'tegal', 'kudus', 'jepara',
    'pati', 'rembang', 'blora', 'purwodadi', 'wonosobo', 'temanggung', 'kendal', 'demak', 'boyolali',
    'klaten', 'sragen', 'karanganyar', 'wonogiri', 'cilacap', 'purbalingga', 'banjarnegara', 'kebumen',
    'purworejo', 'brebes']
    .map(c => [c, 'Jawa Tengah'] as [string, string]),
  // Jawa Barat
  ...['bandung', 'bekasi', 'bogor', 'depok', 'cimahi', 'cirebon', 'sukabumi', 'tasikmalaya', 'garut',
    'cianjur', 'purwakarta', 'karawang', 'subang', 'sumedang', 'majalengka', 'kuningan', 'indramayu', 'banjar']
    .map(c => [c, 'Jawa Barat'] as [string, string]),
  // DKI Jakarta
  ['jakarta', 'DKI Jakarta'],
  // Banten
  ...['tangerang', 'serang', 'cilegon', 'pandeglang', 'lebak'].map(c => [c, 'Banten'] as [string, string]),
  // DI Yogyakarta
  ...['yogyakarta', 'jogja', 'jogjakarta', 'sleman', 'bantul', 'gunungkidul', 'gunung kidul', 'kulon progo', 'kulonprogo']
    .map(c => [c, 'DI Yogyakarta'] as [string, string]),
]

// Aturan ongkir harus sama dengan fungsi create_order() di database.
export const FREE_SHIPPING_MIN = 500000
export const FLAT_SHIPPING_COST = 25000

export function shippingCost(subtotal: number): number {
  if (subtotal <= 0 || subtotal >= FREE_SHIPPING_MIN) return 0
  return FLAT_SHIPPING_COST
}

const SAME_ISLAND_PROVINCES = ['Jawa Tengah', 'Jawa Barat', 'DKI Jakarta', 'Banten', 'DI Yogyakarta']

export function guessProvince(city: string): string {
  const c = city.toLowerCase()
  // Default Jawa Timur: toko berada di Bojonegoro dan mayoritas pembeli lokal
  return CITY_HINTS.find(([keyword]) => c.includes(keyword))?.[1] ?? 'Jawa Timur'
}

// Toko di Bojonegoro, Jawa Timur
export function estimateDelivery(province: string | null, city: string): string {
  const c = city.toLowerCase()
  if (c.includes('bojonegoro')) return '1 - 2 hari'
  const p = province || guessProvince(city)
  if (p === 'Jawa Timur') return '2 - 3 hari'
  if (SAME_ISLAND_PROVINCES.includes(p)) return '3 - 4 hari'
  return '3 - 5 hari'
}
