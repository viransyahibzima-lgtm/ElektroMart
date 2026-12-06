import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation, useRoute } from '@react-navigation/native'
import { supabase } from '@/lib/supabase'
import ProductCard from '@/components/ProductCard'
import type { Category, Product } from '@/types/database'

export default function ProductsScreen() {
  const nav = useNavigation<any>()
  const route = useRoute<any>()

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState<string>(route.params?.search ?? '')
  const [selectedCat, setSelectedCat] = useState<string | null>(route.params?.category ?? null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .order('name')
      .then(({ data }) => setCategories(data ?? []))
  }, [])

  useEffect(() => {
    setSearch(route.params?.search ?? '')
    setSelectedCat(route.params?.category ?? null)
  }, [route.params?.search, route.params?.category])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    let q = supabase.from('products').select('*, category:categories(*)').eq('is_active', true)
    if (search) q = q.ilike('name', `%${search}%`)
    if (selectedCat) q = q.eq('category_id', selectedCat)
    const { data } = await q.order('created_at', { ascending: false }).limit(20)
    setProducts(data ?? [])
    setLoading(false)
  }, [search, selectedCat])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.title}>Semua Produk</Text>
          <Ionicons name="grid-outline" size={20} color="#ee4d2d" />
        </View>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color="#9ca3af" />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari produk..."
            placeholderTextColor="#9ca3af"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        horizontal
        data={[{ id: null as string | null, name: 'Semua' }, ...categories]}
        keyExtractor={c => c.id ?? 'all'}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catList}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => setSelectedCat(item.id ?? null)}
            style={[styles.catChip, selectedCat === item.id && styles.catChipActive]}
          >
            <Text style={[styles.catChipText, selectedCat === item.id && styles.catChipTextActive]}>
              {item.name}
            </Text>
          </TouchableOpacity>
        )}
        style={styles.catRow}
      />

      {loading ? (
        <ActivityIndicator color="#ee4d2d" style={{ marginTop: 40 }} />
      ) : products.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="search-outline" size={48} color="#d1d5db" />
          <Text style={styles.emptyText}>Produk tidak ditemukan</Text>
          <Text style={styles.emptyHint}>Coba kata kunci atau kategori lain</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={p => p.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => nav.navigate('ProductDetail', { slug: item.slug })}
            />
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: { color: '#222', fontSize: 20, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 4,
    paddingHorizontal: 12,
    gap: 8,
    height: 38,
  },
  searchInput: { flex: 1, color: '#222', fontSize: 13, paddingVertical: 0 },
  catRow: {
    backgroundColor: '#fff',
    maxHeight: 48,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  catList: { paddingHorizontal: 12, gap: 8, alignItems: 'center' },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
  },
  catChipActive: { backgroundColor: '#ee4d2d', borderColor: '#ee4d2d' },
  catChipText: { color: '#666', fontSize: 12, fontWeight: '600' },
  catChipTextActive: { color: '#fff' },
  grid: { padding: 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyText: { color: '#444', fontSize: 14, fontWeight: '600' },
  emptyHint: { color: '#9ca3af', fontSize: 12 },
})
