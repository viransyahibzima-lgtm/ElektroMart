import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation, useRoute } from '@react-navigation/native'
import { supabase } from '@/lib/supabase'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import type { Product } from '@/types/database'

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n)
}

export default function ProductDetailScreen() {
  const nav = useNavigation<any>()
  const { params } = useRoute<any>()
  const { addItem } = useCart()
  const { user } = useAuth()
  const [product, setProduct] = useState<Product | null>(null)
  const [qty, setQty] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('products')
      .select('*, category:categories(*)')
      .eq('slug', params.slug)
      .single()
      .then(({ data }) => {
        setProduct(data)
        setLoading(false)
      })
  }, [params.slug])

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ee4d2d" size="large" />
      </View>
    )
  }

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.errText}>Produk tidak ditemukan</Text>
      </View>
    )
  }

  const isOnSale = product.original_price && product.original_price > product.price
  const discount = isOnSale
    ? Math.round(((product.original_price! - product.price) / product.original_price!) * 100)
    : 0

  const requireLogin = () => {
    if (user) return true
    Alert.alert('Login Diperlukan', 'Masuk atau daftar dulu untuk menambahkan produk ke keranjang.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Masuk', onPress: () => nav.navigate('Login') },
    ])
    return false
  }

  const handleAddToCart = async () => {
    // Tamu boleh menambah ke keranjang; login hanya diperlukan saat checkout.
    await addItem(product, qty)
    Alert.alert('Berhasil!', `${product.name} ditambahkan ke keranjang`)
  }

  const handleBuyNow = () => {
    if (!product) return
    nav.navigate('Checkout', {
      buyNow: {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] ?? '',
        stock: product.stock,
        qty,
      },
    })
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: product.images[0] ?? 'https://via.placeholder.com/400' }}
          style={styles.image}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
        />
        {isOnSale && (
          <View style={styles.discBadge}>
            <Text style={styles.discText}>-{discount}%</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        {product.brand && <Text style={styles.brand}>{product.brand}</Text>}
        <Text style={styles.name}>{product.name}</Text>

        {product.rating > 0 && (
          <View style={styles.ratingRow}>
            {[1, 2, 3, 4, 5].map(s => (
              <Ionicons
                key={s}
                name={s <= Math.round(product.rating) ? 'star' : 'star-outline'}
                size={14}
                color="#ffa726"
              />
            ))}
            <Text style={styles.ratingText}>
              {product.rating.toFixed(1)} ({product.review_count} ulasan)
            </Text>
          </View>
        )}

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatRupiah(product.price)}</Text>
          {isOnSale && <Text style={styles.origPrice}>{formatRupiah(product.original_price!)}</Text>}
        </View>

        <View style={styles.stockRow}>
          <Ionicons
            name={product.stock > 0 ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={product.stock > 0 ? '#16a34a' : '#ef4444'}
          />
          <Text style={[styles.stockText, { color: product.stock > 0 ? '#16a34a' : '#ef4444' }]}>
            {product.stock > 0 ? `Tersedia (${product.stock} unit)` : 'Stok Habis'}
          </Text>
        </View>

        {product.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Deskripsi</Text>
            <Text style={styles.desc}>{product.description}</Text>
          </View>
        )}

        {product.specifications && Object.keys(product.specifications).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Spesifikasi</Text>
            {Object.entries(product.specifications).map(([k, v], i) => (
              <View key={k} style={[styles.specRow, i % 2 === 0 ? styles.specEven : null]}>
                <Text style={styles.specKey}>{k}</Text>
                <Text style={styles.specVal}>{typeof v === 'string' ? v : v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.qtyRow}>
          <Text style={styles.qtyLabel}>Jumlah:</Text>
          <View style={styles.qtyControl}>
            <TouchableOpacity onPress={() => setQty(q => Math.max(1, q - 1))} style={styles.qtyBtn} disabled={qty <= 1}>
              <Ionicons name="remove" size={16} color="#ee4d2d" />
            </TouchableOpacity>
            <Text style={styles.qtyVal}>{qty}</Text>
            <TouchableOpacity
              onPress={() => setQty(q => Math.min(product.stock, q + 1))}
              style={styles.qtyBtn} disabled={product.stock <= 0}
            >
              <Ionicons name="add" size={16} color="#ee4d2d" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.cartBtn, product.stock === 0 && styles.btnDisabled]}
            onPress={handleAddToCart}
            disabled={product.stock === 0}
          >
            <Ionicons name="cart-outline" size={18} color={product.stock === 0 ? '#9ca3af' : '#ee4d2d'} />
            <Text style={[styles.cartBtnText, product.stock === 0 && styles.btnTextDisabled]}>
              Masukkan Keranjang
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.buyBtn, product.stock === 0 && styles.btnDisabled]}
            onPress={handleBuyNow}
            disabled={product.stock === 0}
          >
            <Ionicons name="flash" size={18} color="#fff" />
            <Text style={styles.buyBtnText}>Beli</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' },
  errText: { color: '#666' },
  imageWrap: { position: 'relative', aspectRatio: 1, backgroundColor: '#fff' },
  image: { width: '100%', height: '100%' },
  discBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#ee4d2d',
    borderBottomRightRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  discText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  content: { backgroundColor: '#fff', padding: 16, marginTop: 8 },
  brand: { color: '#ee4d2d', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  name: { color: '#222', fontSize: 18, fontWeight: '700', marginBottom: 8, lineHeight: 24 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 10 },
  ratingText: { color: '#888', fontSize: 12, marginLeft: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  price: { color: '#ee4d2d', fontSize: 24, fontWeight: '800' },
  origPrice: { color: '#9ca3af', fontSize: 14, textDecorationLine: 'line-through' },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  stockText: { marginLeft: 6, fontSize: 13 },
  section: { marginBottom: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  sectionTitle: { color: '#222', fontSize: 15, fontWeight: '700', marginBottom: 10 },
  desc: { color: '#666', fontSize: 14, lineHeight: 22 },
  specRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 4 },
  specEven: { backgroundColor: '#fafafa' },
  specKey: { color: '#666', fontSize: 13, width: 120, textTransform: 'capitalize' },
  specVal: { color: '#222', fontSize: 13, flex: 1 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  qtyLabel: { color: '#444', fontSize: 14 },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
  },
  qtyBtn: { paddingHorizontal: 14, paddingVertical: 8 },
  qtyVal: { color: '#222', fontWeight: '700', fontSize: 16, minWidth: 32, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  cartBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#ee4d2d',
    borderRadius: 4,
    paddingVertical: 13,
  },
  cartBtnText: { color: '#ee4d2d', fontWeight: '700', fontSize: 14 },
  buyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ee4d2d',
    borderRadius: 4,
    paddingVertical: 14,
  },
  buyBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnDisabled: { backgroundColor: '#f5f5f5', borderColor: '#e5e7eb' },
  btnTextDisabled: { color: '#9ca3af' },
})
