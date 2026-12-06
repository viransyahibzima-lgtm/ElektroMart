import { NextRequest, NextResponse } from 'next/server'
import { unlink } from 'fs/promises'
import path from 'path'
import { requireAdmin } from '@/lib/adminAuth'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MARKER = '/storage/v1/object/public/products/'

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req)
  if (auth.error) return auth.error

  const body = await req.json().catch(() => null)
  const url = body?.url
  if (typeof url !== 'string' || !url) {
    return NextResponse.json({ error: 'URL gambar tidak valid' }, { status: 400 })
  }

  // URL lama (mis. Unsplash) bukan milik kita, tidak ada file untuk dihapus.
  const idx = url.indexOf(MARKER)
  if (idx >= 0) {
    const rel = url.slice(idx + MARKER.length)
    if (!/^[A-Za-z0-9/_.-]+$/.test(rel) || rel.includes('..')) {
      return NextResponse.json({ error: 'Path tidak valid' }, { status: 400 })
    }
    await auth.admin.storage.from('products').remove([rel])
    await unlink(path.join(process.cwd(), 'public', 'uploads', rel)).catch(() => {})
    return NextResponse.json({ ok: true })
  }

  // Dukungan URL lokal lama: /uploads/products/xxx.png
  if (url.startsWith('/uploads/')) {
    const rel = url.replace(/^\/uploads\//, '')
    if (!/^[A-Za-z0-9/_.-]+$/.test(rel) || rel.includes('..')) {
      return NextResponse.json({ error: 'Path tidak valid' }, { status: 400 })
    }
    await auth.admin.storage.from('products').remove([rel]).catch(() => {})
    await unlink(path.join(process.cwd(), 'public', 'uploads', rel)).catch(() => {})
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ ok: true })
}