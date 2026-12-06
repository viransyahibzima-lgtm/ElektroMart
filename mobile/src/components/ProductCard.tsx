import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import type { Product } from '@/types/database'

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount)
}

interface Props {
  product: Product
  onPress: () => void
}

export default function ProductCard({ product, onPress }: Props) {
  const { addItem } = useCart()
  const { user } = useAuth()
  const nav = useNavigation<any>()

  const requireLogin = () => {
    if (user) return true
    Alert.alert('Login Diperlukan', 'Masuk atau daftar dulu untuk menambahkan produk ke keranjang.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Masuk', onPress: () => nav.navigate('Login') },
    ])
    return false
  }

  const handleBuyNow = () => {
    if (product.stock <= 0) return
    nav.navigate('Checkout', {
      buyNow: {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] ?? '',
        stock: product.stock,
        qty: 1,
      },
    })
  }

  const isOnSale = product.original_price && product.original_price > product.price
  const discount = isOnSale
    ? Math.round(((product.original_price! - product.price) / product.original_price!) * 100)
    : 0

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: product.images[0] ?? 'https://via.placeholder.com/300' }}
            style={styles.image}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
          {isOnSale && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>-{discount}%</Text>
            </View>
          )}
          {product.is_featured && !isOnSale && (
            <View style={[styles.badge, styles.featuredBadge]}>
              <Text style={[styles.badgeText, styles.featuredBadgeText]}>Unggulan</Text>
            </View>
          )}
        </View>

        <View style={styles.content}>
          {product.brand && <Text style={styles.brand}>{product.brand}</Text>}
          <Text style={styles.name} numberOfLines={2}>
            {product.name}
          </Text>
          {product.rating > 0 && (
            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map(star => (
                <Ionicons
                  key={star}
                  name={star <= Math.round(product.rating) ? 'star' : 'star-outline'}
                  size={12}
                  color="#ffa726"
                />
              ))}
              <Text style={styles.ratingText}>{product.rating.toFixed(1)}</Text>
            </View>
          )}
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatRupiah(product.price)}</Text>
            {isOnSale && <Text style={styles.originalPrice}>{formatRupiah(product.original_price!)}</Text>}
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.actionsBare}>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.buyBtn, product.stock === 0 && styles.btnDisabled]}
            onPress={handleBuyNow}
            disabled={product.stock === 0}
          >
            <Text style={[styles.buyBtnText, product.stock === 0 && styles.btnTextDisabled]}>
              {product.stock === 0 ? 'Habis' : 'Beli'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.addBtn, product.stock === 0 && styles.btnDisabled]}
            onPress={() => {
              if (product.stock <= 0) return
              // Tamu boleh menambah ke keranjang; login hanya diperlukan saat checkout.
              void addItem(product)
            }}
            disabled={product.stock === 0}
          >
            <Ionicons name="cart-outline" size={13} color={product.stock === 0 ? '#9ca3af' : '#fff'} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    overflow: 'hidden',
    margin: 4,
  },
  imageContainer: { position: 'relative', aspectRatio: 1, backgroundColor: '#f5f5f5' },
  image: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#ee4d2d',
    borderBottomRightRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  featuredBadge: { backgroundColor: '#fff3ef' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  featuredBadgeText: { color: '#ee4d2d' },
  content: { padding: 8, paddingBottom: 0 },
  brand: {
    color: '#ee4d2d',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  name: { color: '#222', fontSize: 12, fontWeight: '500', marginBottom: 4, lineHeight: 16, minHeight: 32 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 4 },
  ratingText: { color: '#888', fontSize: 10 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  price: { color: '#ee4d2d', fontSize: 13, fontWeight: '700' },
  originalPrice: { color: '#9ca3af', fontSize: 10, textDecorationLine: 'line-through' },
  actionsBare: { paddingHorizontal: 8, paddingBottom: 8, paddingTop: 8 },
  actionsRow: { flexDirection: 'row', gap: 6 },
  buyBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ee4d2d',
    borderRadius: 3,
    paddingVertical: 6,
    backgroundColor: '#fff3ef',
  },
  buyBtnText: { color: '#ee4d2d', fontSize: 11, fontWeight: '600' },
  addBtn: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ee4d2d',
    backgroundColor: '#ee4d2d',
    borderRadius: 3,
    paddingVertical: 6,
  },
  btnDisabled: { borderColor: '#e5e7eb', backgroundColor: '#f9fafb' },
  addBtnText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  btnTextDisabled: { color: '#9ca3af' },
})
