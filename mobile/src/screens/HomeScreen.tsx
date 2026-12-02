import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { supabase } from '@/lib/supabase'
import ProductCard from '@/components/ProductCard'
import { useAuth } from '@/contexts/AuthContext'
import { DEFAULT_SETTINGS, loadSiteSettings } from '@/lib/siteSettings'
import type { Category, Product } from '@/types/database'

function getCategoryIcon(name: string): keyof typeof Ionicons.glyphMap {
  const label = name.toLowerCase()
  if (label.includes('audio') || label.includes('suara')) return 'headset-outline'
  if (label.includes('komputer') || label.includes('laptop')) return 'laptop-outline'
  if (label.includes('hp') || label.includes('phone') || label.includes('seluler')) return 'phone-portrait-outline'
  if (label.includes('kamera')) return 'camera-outline'
  if (label.includes('tv') || label.includes('televisi')) return 'tv-outline'
  if (label.includes('game') || label.includes('gaming')) return 'game-controller-outline'
  if (label.includes('aksesoris')) return 'hardware-chip-outline'
  return 'grid-outline'
}

export default function HomeScreen() {
  const nav = useNavigation<any>()
  const { user, profile } = useAuth()
  const [featured, setFeatured] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [unread, setUnread] = useState(0)
  const [settings, setSettings] = useState<Record<string, string>>({ ...DEFAULT_SETTINGS })

  useFocusEffect(useCallback(() => {
    if (!user) {
      setUnread(0)
      return
    }
    const refreshUnread = () => {
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
        .then(({ count }) => setUnread(count ?? 0))
    }
    refreshUnread()
    const t = setInterval(refreshUnread, 15000)
    return () => clearInterval(t)
  }, [user]))

  useEffect(() => {
    Promise.all([
      supabase.from('products').select('*, category:categories(*)').eq('is_featured', true).eq('is_active', true).limit(6),
      supabase.from('categories').select('*').order('name'),
      loadSiteSettings(),
    ]).then(([prods, cats, siteSettings]) => {
      setFeatured(prods.data ?? [])
      setCategories(cats.data ?? [])
      setSettings(siteSettings)
      setLoading(false)
    })
  }, [])

  const goToProducts = (params?: { search?: string; category?: string }) => {
    nav.navigate('Tabs', { screen: 'Products', params })
  }

  const handleSearch = () => {
    const keyword = search.trim()
    goToProducts(keyword ? { search: keyword } : undefined)
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.headerTop}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>
                Halo, {profile?.full_name?.split(' ')[0] ?? (user ? 'Pelanggan' : 'Sobat')} 👋
              </Text>
              <Text style={styles.title}>ElektroMart</Text>
            </View>
            <TouchableOpacity style={styles.notifBtn} onPress={() => nav.navigate('Notifications')} accessibilityLabel="Notifikasi">
              <Ionicons name="notifications-outline" size={22} color="#fff" />
              {unread > 0 && <View style={styles.notifDot} />}
            </TouchableOpacity>
          </View>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color="#9ca3af" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari produk elektronik..."
              placeholderTextColor="#9ca3af"
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
              <Text style={styles.searchBtnText}>Cari</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Kategori Pilihan</Text>
          <TouchableOpacity onPress={() => goToProducts()}>
            <Text style={styles.seeAll}>Semua</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={styles.catItem}
              onPress={() => goToProducts({ category: cat.id })}
            >
              <View style={styles.catIcon}>
                <Ionicons name={getCategoryIcon(cat.name)} size={24} color="#ee4d2d" />
              </View>
              <Text style={styles.catName} numberOfLines={2}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <TouchableOpacity style={styles.flashBanner} onPress={() => goToProducts()} activeOpacity={0.9}>
        <View style={styles.flashTop}>
          <View style={styles.flashTag}>
            <Ionicons name="flash" size={12} color="#ee4d2d" />
            <Text style={styles.flashTagText}>FLASH SALE</Text>
          </View>
          <Text style={styles.flashNote}>Hari ini saja</Text>
        </View>
        <Text style={styles.flashTitle}>{settings.flash_title}</Text>
        <Text style={styles.flashSub}>
          {settings.flash_subtitle}
        </Text>
        <View style={styles.flashCta}>
          <Text style={styles.flashCtaText}>Belanja Sekarang</Text>
          <Ionicons name="arrow-forward" size={14} color="#fff" />
        </View>
        <View style={styles.flashDecor1} pointerEvents="none" />
        <View style={styles.flashDecor2} pointerEvents="none" />
      </TouchableOpacity>

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Produk Unggulan</Text>
          <TouchableOpacity onPress={() => goToProducts()}>
            <Text style={styles.seeAll}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>
        {loading ? (
          <ActivityIndicator color="#ee4d2d" style={{ marginTop: 20 }} />
        ) : featured.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada produk unggulan.</Text>
        ) : (
          <FlatList
            data={featured}
            keyExtractor={p => p.id}
            numColumns={2}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <ProductCard
                product={item}
                onPress={() => nav.navigate('ProductDetail', { slug: item.slug })}
              />
            )}
            contentContainerStyle={styles.grid}
          />
        )}
      </View>

      <View style={styles.promoBanner}>
        <Ionicons name="car-outline" size={26} color="#ee4d2d" />
        <View style={styles.promoText}>
          <Text style={styles.promoTitle}>Gratis Ongkir!</Text>
          <Text style={styles.promoSub}>Untuk pembelian di atas Rp 500.000</Text>
        </View>
      </View>

      <View style={{ height: 16 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  headerTop: { backgroundColor: '#f53d2d' },
  header: {
    backgroundColor: '#ee4d2d',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 16,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  greeting: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  title: { color: '#fff', fontSize: 24, fontWeight: '800' },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#facc15',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 4,
    paddingLeft: 12,
    height: 40,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: '#222', fontSize: 13, paddingVertical: 0 },
  searchBtn: {
    height: 40,
    paddingHorizontal: 16,
    backgroundColor: '#ee4d2d',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  card: { backgroundColor: '#fff', marginHorizontal: 8, marginTop: 8, padding: 12, borderRadius: 4 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { color: '#222', fontSize: 15, fontWeight: '700' },
  seeAll: { color: '#ee4d2d', fontSize: 12, fontWeight: '600' },
  catScroll: { gap: 4 },
  catItem: { width: 72, alignItems: 'center', paddingVertical: 4 },
  catIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fff3ef',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catName: { color: '#444', fontSize: 11, fontWeight: '500', textAlign: 'center' },
  flashBanner: {
    marginHorizontal: 8,
    marginTop: 8,
    backgroundColor: '#f53d2d',
    borderRadius: 4,
    padding: 16,
    overflow: 'hidden',
  },
  flashTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  flashTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  flashTagText: { color: '#ee4d2d', fontSize: 10, fontWeight: '800' },
  flashNote: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '600' },
  flashTitle: { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 6 },
  flashSub: { color: 'rgba(255,255,255,0.9)', fontSize: 12, lineHeight: 18, marginBottom: 12, maxWidth: '78%' },
  flashCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  flashCtaText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  flashDecor1: {
    position: 'absolute',
    top: -40,
    right: -20,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  flashDecor2: {
    position: 'absolute',
    bottom: -30,
    right: 60,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  grid: { padding: 0 },
  emptyText: { color: '#9ca3af', fontSize: 13, textAlign: 'center', paddingVertical: 20 },
  promoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff7f4',
    marginHorizontal: 8,
    marginTop: 8,
    padding: 14,
    borderRadius: 4,
  },
  promoText: { flex: 1 },
  promoTitle: { color: '#ee4d2d', fontSize: 14, fontWeight: '700', marginBottom: 2 },
  promoSub: { color: '#666', fontSize: 12 },
})
