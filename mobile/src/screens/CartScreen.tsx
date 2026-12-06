import React from 'react'
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { shippingCost } from '@/lib/shipping'

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n)
}

export default function CartScreen() {
  const nav = useNavigation<any>()
  const { items, removeItem, updateQuantity, totalItems, totalPrice } = useCart()
  const { user } = useAuth()

  const total = totalPrice
  const shipping = shippingCost(total)

  const goCheckout = () => {
    if (!user) {
      Alert.alert(
        'Login Diperlukan',
        'Masuk dulu untuk melanjutkan ke checkout. Keranjangmu tetap tersimpan.',
        [
          { text: 'Batal', style: 'cancel' },
          { text: 'Masuk', onPress: () => nav.navigate('Login') },
        ]
      )
      return
    }
    nav.navigate('Checkout')
  }

  if (totalItems === 0) {
    return (
      <View style={styles.empty}>
        <Ionicons name="cart-outline" size={72} color="#d1d5db" />
        <Text style={styles.emptyTitle}>Keranjang Kosong</Text>
        <Text style={styles.emptyDesc}>Belum ada produk di keranjang kamu</Text>
        <TouchableOpacity style={styles.shopBtn} onPress={() => nav.navigate('Tabs', { screen: 'Products' })}>
          <Text style={styles.shopBtnText}>Mulai Belanja</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="cart-outline" size={20} color="#ee4d2d" />
        <Text style={styles.title}>Keranjang ({totalItems})</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={i => i.product_id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Image
              source={{ uri: item.product.images[0] ?? 'https://via.placeholder.com/80' }}
              style={styles.itemImage}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            <View style={styles.itemInfo}>
              {item.product.brand && <Text style={styles.itemBrand}>{item.product.brand}</Text>}
              <Text style={styles.itemName} numberOfLines={2}>{item.product.name}</Text>
              <Text style={styles.itemPrice}>{formatRupiah(item.product.price)}</Text>
              <View style={styles.qtyRow}>
                <TouchableOpacity
                  onPress={() => updateQuantity(item.product_id, item.quantity - 1)}
                  style={styles.qtyBtn}
                >
                  <Ionicons name="remove" size={14} color="#ee4d2d" />
                </TouchableOpacity>
                <Text style={styles.qtyText}>{item.quantity}</Text>
                <TouchableOpacity
                  onPress={() => updateQuantity(item.product_id, item.quantity + 1)}
                  style={styles.qtyBtn}
                >
                  <Ionicons name="add" size={14} color="#ee4d2d" />
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity onPress={() => removeItem(item.product_id)} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={18} color="#9ca3af" />
            </TouchableOpacity>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryVal}>{formatRupiah(total)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Ongkir</Text>
              <Text style={[styles.summaryVal, shipping === 0 && styles.free]}>
                {shipping === 0 ? 'GRATIS' : formatRupiah(shipping)}
              </Text>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalVal}>{formatRupiah(total + shipping)}</Text>
            </View>
            <TouchableOpacity style={styles.checkoutBtn} onPress={goCheckout}>
              <Text style={styles.checkoutBtnText}>Checkout</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  empty: { flex: 1, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyTitle: { color: '#222', fontSize: 18, fontWeight: '700' },
  emptyDesc: { color: '#888', fontSize: 13 },
  shopBtn: { backgroundColor: '#ee4d2d', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 4, marginTop: 8 },
  shopBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: { color: '#222', fontSize: 18, fontWeight: '700' },
  list: { padding: 8, paddingBottom: 32 },
  item: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 4,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  itemImage: { width: 72, height: 72, borderRadius: 4, backgroundColor: '#f5f5f5' },
  itemInfo: { flex: 1, marginLeft: 12 },
  itemBrand: { color: '#ee4d2d', fontSize: 10, fontWeight: '700', textTransform: 'uppercase', marginBottom: 2 },
  itemName: { color: '#222', fontSize: 13, fontWeight: '500', marginBottom: 4 },
  itemPrice: { color: '#ee4d2d', fontWeight: '700', fontSize: 14, marginBottom: 8 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 26,
    height: 26,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: { color: '#222', fontWeight: '600', minWidth: 20, textAlign: 'center' },
  deleteBtn: { padding: 8 },
  summary: {
    backgroundColor: '#fff',
    borderRadius: 4,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { color: '#666', fontSize: 13 },
  summaryVal: { color: '#222', fontSize: 13 },
  free: { color: '#16a34a', fontWeight: '700' },
  totalRow: { borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 10, marginTop: 4 },
  totalLabel: { color: '#222', fontWeight: '700', fontSize: 14 },
  totalVal: { color: '#ee4d2d', fontWeight: '800', fontSize: 18 },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ee4d2d',
    borderRadius: 4,
    paddingVertical: 14,
    marginTop: 4,
  },
  checkoutBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
})
