import * as ImagePicker from 'expo-image-picker'
import { supabase } from '@/lib/supabase'

export async function pickImage(aspect: [number, number] = [1, 1]): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!perm.granted) throw new Error('Izin galeri diperlukan untuk memilih foto')
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.8,
    allowsEditing: true,
    aspect,
  })
  if (result.canceled) return null
  return result.assets[0]?.uri ?? null
}

function mimeFromUri(uri: string) {
  const ext = uri.split('.').pop()?.toLowerCase()
  if (ext === 'png') return { mime: 'image/png', ext: 'png' }
  if (ext === 'webp') return { mime: 'image/webp', ext: 'webp' }
  return { mime: 'image/jpeg', ext: 'jpg' }
}

export async function uploadAdminImage(uri: string, folder: 'products' | 'content'): Promise<string> {
  const base = process.env.EXPO_PUBLIC_API_URL
  if (!base) throw new Error('EXPO_PUBLIC_API_URL belum diisi di .env')
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Sesi habis. Silakan masuk ulang.')

  const { mime, ext } = mimeFromUri(uri)
  const form = new FormData()
  form.append('file', { uri, name: `upload-${Date.now()}.${ext}`, type: mime } as unknown as Blob)
  form.append('folder', folder)

  const res = await fetch(`${base}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}` },
    body: form,
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? 'Upload gagal')
  return body.url as string
}

export async function deleteAdminMedia(url: string) {
  if (!url) return
  const base = process.env.EXPO_PUBLIC_API_URL
  if (!base) return
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return
  await fetch(`${base}/api/admin/delete-media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ url }),
  }).catch(() => null)
}
