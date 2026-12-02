import React, { useCallback, useState } from 'react'
import {
  View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { supabase } from '@/lib/supabase'
import { pickImage, uploadAdminImage, deleteAdminMedia } from '@/lib/adminMedia'
import { DEFAULT_SETTINGS, loadSiteSettings } from '@/lib/siteSettings'

const TEXT_KEYS = [
  'hero_tag', 'hero_title', 'hero_subtitle', 'hero_cta', 'hero_href', 'hero_image',
  'flash_title', 'flash_subtitle',
  'bottom_title', 'bottom_subtitle', 'bottom_cta',
]

export default function AdminContentScreen() {
  const [settings, setSettings] = useState<Record<string, string>>({ ...DEFAULT_SETTINGS })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [originalHero, setOriginalHero] = useState('')

  useFocusEffect(useCallback(() => {
    loadSiteSettings().then(s => {
      setSettings(s)
      setOriginalHero(s.hero_image ?? '')
      setLoading(false)
    })
  }, []))

  const set = (key: string, value: string) => setSettings(s => ({ ...s, [key]: value }))

  const handlePickHero = async () => {
    try {
      setUploading(true)
      const uri = await pickImage([16, 9])
      if (!uri) return
      const url = await uploadAdminImage(uri, 'content')
      set('hero_image', url)
    } catch (err) {
      Alert.alert('Upload Gagal', err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    const rows = TEXT_KEYS.map(key => ({
      key,
      value: settings[key] ?? '',
      updated_at: new Date().toISOString(),
    }))
    const { error } = await supabase.from('site_settings').upsert(rows, { onConflict: 'key' })
    setSaving(false)
    if (error) {
      Alert.alert('Gagal menyimpan', error.message)
      return
    }
    if (originalHero && originalHero !== settings.hero_image) {
      deleteAdminMedia(originalHero)
    }
    setOriginalHero(settings.hero_image ?? '')
    Alert.alert('Tersimpan', 'Konten beranda berhasil diperbarui.')
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ee4d2d" />
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Ionicons name="image-outline" size={16} color="#ee4d2d" />
          <Text style={styles.sectionTitle}>Banner Utama (Website)</Text>
        </View>
        <View style={styles.imageRow}>
          {settings.hero_image ? (
            <Image source={{ uri: settings.hero_image }} style={styles.heroPreview} contentFit="cover" cachePolicy="memory-disk" />
          ) : (
            <View style={[styles.heroPreview, styles.previewEmpty]}>
              <Ionicons name="image-outline" size={26} color="#9ca3af" />
            </View>
          )}
          <TouchableOpacity style={styles.pickBtn} onPress={handlePickHero} disabled={uploading}>
            {uploading ? <ActivityIndicator size="small" color="#ee4d2d" /> : <Ionicons name="cloud-upload-outline" size={18} color="#ee4d2d" />}
            <Text style={styles.pickBtnText}>{uploading ? 'Mengunggah...' : 'Pilih Foto'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Label</Text>
        <TextInput style={styles.input} value={settings.hero_tag} onChangeText={v => set('hero_tag', v)} placeholder="BARU" placeholderTextColor="#9ca3af" />
        <Text style={styles.label}>Judul</Text>
        <TextInput style={styles.input} value={settings.hero_title} onChangeText={v => set('hero_title', v)} placeholder="iPhone 15 Pro Max" placeholderTextColor="#9ca3af" />
        <Text style={styles.label}>Subjudul</Text>
        <TextInput style={styles.input} value={settings.hero_subtitle} onChangeText={v => set('hero_subtitle', v)} placeholder="Titanium. So strong..." placeholderTextColor="#9ca3af" />
        <Text style={styles.label}>Teks Tombol</Text>
        <TextInput style={styles.input} value={settings.hero_cta} onChangeText={v => set('hero_cta', v)} placeholder="Beli Sekarang" placeholderTextColor="#9ca3af" />
        <Text style={styles.label}>Link Tombol</Text>
        <TextInput style={styles.input} value={settings.hero_href} onChangeText={v => set('hero_href', v)} autoCapitalize="none" placeholder="/products" placeholderTextColor="#9ca3af" />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Ionicons name="flash-outline" size={16} color="#ee4d2d" />
          <Text style={styles.sectionTitle}>Banner Flash Sale (Aplikasi HP)</Text>
        </View>
        <Text style={styles.label}>Judul</Text>
        <TextInput style={styles.input} value={settings.flash_title} onChangeText={v => set('flash_title', v)} placeholder="Diskon Hingga 30% Off!" placeholderTextColor="#9ca3af" />
        <Text style={styles.label}>Subjudul</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          value={settings.flash_subtitle}
          onChangeText={v => set('flash_subtitle', v)}
          multiline
          placeholder="Elektronik pilihan dengan harga terbaik..."
          placeholderTextColor="#9ca3af"
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Ionicons name="megaphone-outline" size={16} color="#ee4d2d" />
          <Text style={styles.sectionTitle}>Banner Bawah (Website)</Text>
        </View>
        <Text style={styles.label}>Judul</Text>
        <TextInput style={styles.input} value={settings.bottom_title} onChangeText={v => set('bottom_title', v)} placeholder="Daftar Sekarang & Dapatkan Voucher" placeholderTextColor="#9ca3af" />
        <Text style={styles.label}>Subjudul</Text>
        <TextInput style={styles.input} value={settings.bottom_subtitle} onChangeText={v => set('bottom_subtitle', v)} placeholder="Diskon Rp 50.000 untuk pembelian pertamamu" placeholderTextColor="#9ca3af" />
        <Text style={styles.label}>Teks Tombol</Text>
        <TextInput style={styles.input} value={settings.bottom_cta} onChangeText={v => set('bottom_cta', v)} placeholder="Daftar Gratis" placeholderTextColor="#9ca3af" />
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
        <Ionicons name="save-outline" size={18} color="#fff" />
        <Text style={styles.saveText}>{saving ? 'Menyimpan...' : 'Simpan Konten'}</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' },
  content: { padding: 12, gap: 10, paddingBottom: 28 },
  section: { backgroundColor: '#fff', borderRadius: 10, padding: 14, gap: 4 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#111' },
  label: { fontSize: 12, fontWeight: '600', color: '#374151', marginTop: 6 },
  input: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111' },
  textarea: { minHeight: 64, textAlignVertical: 'top' },
  imageRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  heroPreview: { width: 130, height: 76, borderRadius: 8, backgroundColor: '#f3f4f6' },
  previewEmpty: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderStyle: 'dashed' },
  pickBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fef2f2', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  pickBtnText: { color: '#ee4d2d', fontSize: 12, fontWeight: '700' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#ee4d2d', borderRadius: 10, paddingVertical: 14, marginTop: 4 },
  saveText: { color: '#fff', fontWeight: '800', fontSize: 15 },
})
