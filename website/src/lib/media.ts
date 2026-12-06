// Gunakan URL Supabase Storage langsung agar aman di Vercel (filesystem lokal tidak persisten).
// URL /uploads/... lama tetap didukung (hasil upload lokal/dev).
export function mediaSrc(url?: string | null): string {
  if (!url) return '/placeholder.svg'
  return url
}
