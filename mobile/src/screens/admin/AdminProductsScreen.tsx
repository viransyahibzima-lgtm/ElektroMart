import React, { useCallback, useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
  TextInput, Modal, Alert, Switch, KeyboardAvoidingView, Platform,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { supabase } from '@/lib/supabase'
import { pickImage, uploadAdminImage, deleteAdminMedia } from '@/lib/adminMedia'
import type { Category, Product } from '@/types/database'

type FormState = {
  id: string | null
  name: string
  category_id: string
  price: string
  original_price: string
  stock: string
  description: string
  image: string
  is_active: boolean
}

const emptyForm: FormState = {
  id: null,
  name: '',
  category_id: '',
  price: '',
  original_price: '',
  stock: '',
  description: '',
  image: '',
  is_active: true,
}

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'produk'
}

export default function AdminProductsScreen() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [originalImage, setOriginalImage] = useState('')

  const load = useCallback(async () => {
    const [{ data: prods }, { data: cats }] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
    ])
    setProducts((prods as Product[]) ?? [])
    setCategories((cats as Category[]) ?? [])
    setLoading(false)
  }, [])

  useFocusEffect(useCallback(() => {
    load()
    const t = setInterval(load, 20000)
    return () => clearInterval(t)
  }, [load]))

  const categoryName = (id: string | null) =>
    categories.find(c => c.id === id)?.name ?? 'Tanpa kategori'

  const filtered = search.trim()
    ? products.filter(p => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    : products

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm(f => ({ ...f, [key]: value }))

  const openCreate = () => {
    setForm({ ...emptyForm, category_id: categories[0]?.id ?? '' })
    setOriginalImage('')
    setModalOpen(true)
  }

  const openEdit = (product: Product) => {
    setOriginalImage(product.images?.[0] ?? '')
    setForm({
      id: product.id,
      name: product.name,
      category_id: product.category_id ?? '',
      price: String(product.price),
      original_price: product.original_price ? String(product.original_price) : '',
      stock: String(product.stock),
      description: product.description ?? '',
      image: product.images?.[0] ?? '',
      is_active: product.is_active,
    })
    setModalOpen(true)
  }

  const handlePickImage = async () => {
    try {
      setUploading(true)
      const uri = await pickImage()
      if (!uri) return
      const url = await uploadAdminImage(uri, 'products')
      set('image', url)
    } catch (err) {
      Alert.alert('Upload Gagal', err instanceof Error ? err.message : 'Terjadi kesalahan')
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async () => {
    const name = form.name.trim()
    const price = Number(form.price.replace(/[^0-9]/g, ''))
    if (!name) return Alert.alert('Lengkapi data', 'Nama produk wajib diisi')
    if (!price || price <= 0) return Alert.alert('Lengkapi data', 'Harga produk wajib diisi')

    setSaving(true)
    const payload = {
      name,
      category_id: form.category_id || null,
      price,
      original_price: Number(form.original_price.replace(/[^0-9]/g, '')) || null,
      stock: Number(form.stock.replace(/[^0-9]/g, '')) || 0,
      description: form.description.trim() || null,
      images: form.image.trim() ? [form.image.trim()] : [],
      is_active: form.is_active,
    }

    let error = null
    if (form.id) {
      const res = await supabase.from('products').update(payload).eq('id', form.id)
      error = res.error
    } else {
      const slug = slugify(name)
      let res = await supabase.from('products').insert({ ...payload, slug, specifications: {} })
      if (res.error?.code === '23505') {
        res = await supabase.from('products').insert({
          ...payload,
          slug: `${slug}-${Date.now().toString(36).slice(-4)}`,
          specifications: {},
        })
      }
      error = res.error
    }

    setSaving(false)
    if (error) {
      Alert.alert('Gagal menyimpan', error.message)
      return
    }
    if (originalImage && originalImage !== form.image) {
      deleteAdminMedia(originalImage)
    }
    setModalOpen(false)
    load()
  }

  const handleDelete = (product: Product) => {
    Alert.alert('Hapus Produk', `Hapus "${product.name}"? Tindakan ini tidak bisa dibatalkan.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('products').delete().eq('id', product.id)
          if (error) {
            Alert.alert('Gagal', 'Produk tidak bisa dihapus')
            return
          }
          await Promise.all((product.images ?? []).map(deleteAdminMedia))
          load()
        },
      },
    ])
  }

  const toggleActive = async (product: Product) => {
    const { error } = await supabase
      .from('products')
      .update({ is_active: !product.is_active })
      .eq('id', product.id)
    if (error) {
      Alert.alert('Gagal', 'Status produk tidak bisa diubah')
      return
    }
    load()
  }

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color="#9ca3af" />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Cari produk..."
            placeholderTextColor="#9ca3af"
          />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={openCreate}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addText}>Tambah</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#ee4d2d" style={{ marginTop: 40 }} />
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cube-outline" size={56} color="#d1d5db" />
          <Text style={styles.emptyTitle}>Belum ada produk</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {filtered.map(product => (
            <View key={product.id} style={styles.card}>
              {product.images?.[0] ? (
                <Image source={{ uri: product.images[0] }} style={styles.thumb} contentFit="cover" cachePolicy="memory-disk" />
              ) : (
                <View style={[styles.thumb, styles.thumbEmpty]}>
                  <Ionicons name="cube-outline" size={22} color="#9ca3af" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
                  {!product.is_active && (
                    <View style={styles.inactiveChip}>
                      <Text style={styles.inactiveText}>Nonaktif</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.meta}>{formatRupiah(product.price)} • Stok {product.stock}</Text>
                <Text style={styles.metaLight}>{categoryName(product.category_id)}</Text>
                <View style={styles.rowActions}>
                  <TouchableOpacity style={styles.smallBtn} onPress={() => openEdit(product)}>
                    <Ionicons name="create-outline" size={13} color="#ee4d2d" />
                    <Text style={styles.smallBtnText}>Ubah</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.smallBtn} onPress={() => toggleActive(product)}>
                    <Ionicons name={product.is_active ? 'eye-off-outline' : 'eye-outline'} size={13} color="#6b7280" />
                    <Text style={[styles.smallBtnText, { color: '#6b7280' }]}>
                      {product.is_active ? 'Sembunyikan' : 'Tampilkan'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.smallBtn} onPress={() => handleDelete(product)}>
                    <Ionicons name="trash-outline" size={13} color="#ef4444" />
                    <Text style={[styles.smallBtnText, { color: '#ef4444' }]}>Hapus</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{form.id ? 'Ubah Produk' : 'Tambah Produk'}</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              <Text style={styles.label}>Nama Produk</Text>
              <TextInput style={styles.input} value={form.name} onChangeText={v => set('name', v)} placeholder="Samsung Galaxy S24" placeholderTextColor="#9ca3af" />

              <Text style={styles.label}>Kategori</Text>
              <View style={styles.chipsWrap}>
                {categories.map(c => (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.chip, form.category_id === c.id && styles.chipActive]}
                    onPress={() => set('category_id', c.id)}
                  >
                    <Text style={[styles.chipText, form.category_id === c.id && styles.chipTextActive]}>{c.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Harga (Rp)</Text>
              <TextInput style={styles.input} value={form.price} onChangeText={v => set('price', v)} keyboardType="number-pad" placeholder="14999000" placeholderTextColor="#9ca3af" />

              <Text style={styles.label}>Harga Asli (opsional)</Text>
              <TextInput style={styles.input} value={form.original_price} onChangeText={v => set('original_price', v)} keyboardType="number-pad" placeholder="16999000" placeholderTextColor="#9ca3af" />

              <Text style={styles.label}>Stok</Text>
              <TextInput style={styles.input} value={form.stock} onChangeText={v => set('stock', v)} keyboardType="number-pad" placeholder="10" placeholderTextColor="#9ca3af" />

              <Text style={styles.label}>Deskripsi</Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                value={form.description}
                onChangeText={v => set('description', v)}
                multiline
                placeholder="Deskripsi singkat produk"
                placeholderTextColor="#9ca3af"
              />

              <Text style={styles.label}>Foto Produk</Text>
              <View style={styles.imageRow}>
                {form.image ? (
                  <View style={styles.previewWrap}>
                    <Image source={{ uri: form.image }} style={styles.preview} contentFit="cover" cachePolicy="memory-disk" />
                    <TouchableOpacity style={styles.removeBtn} onPress={() => set('image', '')} accessibilityLabel="Hapus foto">
                      <Ionicons name="close" size={14} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={[styles.preview, styles.previewEmpty]}>
                    <Ionicons name="image-outline" size={22} color="#9ca3af" />
                  </View>
                )}
                <TouchableOpacity style={styles.pickBtn} onPress={handlePickImage} disabled={uploading}>
                  {uploading ? (
                    <ActivityIndicator size="small" color="#ee4d2d" />
                  ) : (
                    <Ionicons name="cloud-upload-outline" size={18} color="#ee4d2d" />
                  )}
                  <Text style={styles.pickBtnText}>{uploading ? 'Mengunggah...' : 'Pilih Foto'}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.label}>Tampilkan di toko</Text>
                <Switch
                  value={form.is_active}
                  onValueChange={v => set('is_active', v)}
                  trackColor={{ true: '#ee4d2d80', false: '#e5e7eb' }}
                  thumbColor={form.is_active ? '#ee4d2d' : '#f4f4f5'}
                />
              </View>
            </ScrollView>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveText}>{saving ? 'Menyimpan...' : 'Simpan'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  toolbar: { flexDirection: 'row', gap: 8, padding: 12 },
  searchWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 12, height: 42 },
  searchInput: { flex: 1, color: '#111', fontSize: 13, paddingVertical: 0 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ee4d2d', borderRadius: 8, paddingHorizontal: 12 },
  addText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyTitle: { color: '#374151', fontSize: 15, fontWeight: '700' },
  list: { paddingHorizontal: 12, paddingBottom: 24, gap: 8 },
  card: { flexDirection: 'row', gap: 12, backgroundColor: '#fff', borderRadius: 10, padding: 12 },
  thumb: { width: 58, height: 58, borderRadius: 8, backgroundColor: '#f3f4f6' },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: '#111' },
  inactiveChip: { backgroundColor: '#ef444415', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1 },
  inactiveText: { color: '#ef4444', fontSize: 10, fontWeight: '700' },
  meta: { fontSize: 12, color: '#374151', marginTop: 3, fontWeight: '600' },
  metaLight: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
  rowActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  smallBtn: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  smallBtnText: { fontSize: 11, fontWeight: '700', color: '#ee4d2d' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 18, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#111' },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginTop: 4 },
  input: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111' },
  textarea: { minHeight: 70, textAlignVertical: 'top' },
  imageRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewWrap: { position: 'relative' },
  preview: { width: 84, height: 84, borderRadius: 10, backgroundColor: '#f3f4f6' },
  previewEmpty: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderStyle: 'dashed' },
  removeBtn: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  pickBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fef2f2', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  pickBtnText: { color: '#ee4d2d', fontSize: 12, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#fff' },
  chipActive: { borderColor: '#ee4d2d', backgroundColor: '#ee4d2d10' },
  chipText: { fontSize: 12, color: '#6b7280', fontWeight: '600' },
  chipTextActive: { color: '#ee4d2d' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  saveBtn: { backgroundColor: '#ee4d2d', borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  saveText: { color: '#fff', fontWeight: '800', fontSize: 15 },
})
