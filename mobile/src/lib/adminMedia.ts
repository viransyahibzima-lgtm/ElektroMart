import * as ImagePicker from 'expo-image-picker'
import * as FileSystem from 'expo-file-system'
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

function mimeFromUri(uri: string): { mime: string; ext: string } {
  const ext = uri.split('.').pop()?.toLowerCase()
  if (ext === 'png') return { mime: 'image/png', ext: 'png' }
  if (ext === 'webp') return { mime: 'image/webp', ext: 'webp' }
  return { mime: 'image/jpeg', ext: 'jpg' }
}

/**
 * Upload gambar langsung ke Supabase Storage dari mobile.
 * Tidak memerlukan server perantara — menggunakan session user admin yang sedang login.
 */
export async function uploadAdminImage(uri: string, folder: 'products' | 'content'): Promise<string> {
  const { mime, ext } = mimeFromUri(uri)
  const filename = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  // Baca file sebagai base64 lalu konversi ke ArrayBuffer
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  })

  // Konversi base64 ke Uint8Array
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }

  const { error } = await supabase.storage
    .from('products')
    .upload(filename, bytes, {
      contentType: mime,
      upsert: false,
    })

  if (error) throw new Error(`Upload gagal: ${error.message}`)

  const { data } = supabase.storage.from('products').getPublicUrl(filename)
  return data.publicUrl
}

/**
 * Hapus gambar dari Supabase Storage.
 */
export async function deleteAdminMedia(url: string): Promise<void> {
  if (!url) return
  const supabaseUrl = (process.env as Record<string, string | undefined>).EXPO_PUBLIC_SUPABASE_URL ?? ''
  if (!supabaseUrl) return

  // Ekstrak path dari URL: .../storage/v1/object/public/products/folder/file.jpg
  const marker = '/storage/v1/object/public/products/'
  const idx = url.indexOf(marker)
  if (idx < 0) return

  const path = url.slice(idx + marker.length)
  if (!path || path.includes('..')) return

  await supabase.storage.from('products').remove([path]).catch(() => null)
}
