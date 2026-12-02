import { NextRequest, NextResponse } from 'next/server'
import { mkdir, writeFile, unlink } from 'fs/promises'
import path from 'path'
import { requireAdmin } from '@/lib/adminAuth'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const FOLDERS = new Set(['products', 'content'])
const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}
const MAX_SIZE = 5 * 1024 * 1024

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req)
  if (auth.error) return auth.error

  const form = await req.formData()
  const file = form.get('file')
  const folder = String(form.get('folder') ?? 'products')

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File gambar tidak ditemukan' }, { status: 400 })
  }
  if (!FOLDERS.has(folder)) {
    return NextResponse.json({ error: 'Folder tidak valid' }, { status: 400 })
  }

  const ext = ALLOWED[file.type]
  if (!ext) {
    return NextResponse.json({ error: 'Format harus JPG, PNG, atau WEBP' }, { status: 415 })
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'Ukuran gambar maksimal 5 MB' }, { status: 413 })
  }

  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const relPath = `${folder}/${name}`
  const buffer = Buffer.from(await file.arrayBuffer())

  // 1) Simpan dulu di folder public lokal (agar web tetap bisa offline)
  const dir = path.join(process.cwd(), 'public', 'uploads', folder)
  await mkdir(dir, { recursive: true })
  const localFile = path.join(dir, name)
  await writeFile(localFile, buffer)

  // 2) Salin juga ke Supabase Storage
  const { error } = await auth.admin.storage
    .from('products')
    .upload(relPath, buffer, { contentType: file.type, upsert: false })

  if (error) {
    await unlink(localFile).catch(() => {})
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const { data } = auth.admin.storage.from('products').getPublicUrl(relPath)

  return NextResponse.json({ url: data.publicUrl, localPath: `/uploads/${relPath}` })
}
