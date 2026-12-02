const BUCKET_PATH = '/storage/v1/object/public/products/'

// Gambar hasil upload admin disimpan juga di website/public/uploads.
// Di web, prioritaskan file lokal supaya tetap tampil saat offline.
export function mediaSrc(url?: string | null): string {
  if (!url) return '/placeholder.png'
  const idx = url.indexOf(BUCKET_PATH)
  if (idx >= 0) return `/uploads/${url.slice(idx + BUCKET_PATH.length)}`
  return url
}
