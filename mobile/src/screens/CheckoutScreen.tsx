import React, { useCallback, useEffect, useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator,
  Modal, KeyboardAvoidingView, Platform,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation, useRoute } from '@react-navigation/native'
import type { StackNavigationProp } from '@react-navigation/stack'
import { supabase } from '@/lib/supabase'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { PROVINCES, estimateDelivery, shippingCost } from '@/lib/shipping'
import type { RootStackParamList } from '@/navigation/AppNavigator'
import type { UserAddress } from '@/types/database'

type Nav = StackNavigationProp<RootStackParamList>

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

const paymentMethods = [
  { id: 'shopeepay', label: 'ShopeePay', desc: 'Bayar dengan saldo ShopeePay', icon: '??' },
  { id: 'gopay', label: 'GoPay', desc: 'Bayar dengan saldo GoPay', icon: '??' },
  { id: 'ovo', label: 'OVO', desc: 'Bayar dengan saldo OVO', icon: '??' },
  { id: 'transfer_bank', label: 'Transfer Bank', desc: 'BCA / BNI / Mandiri / BRI', icon: '??' },
  { id: 'cod', label: 'Bayar di Tempat (COD)', desc: 'Bayar saat barang diterima', icon: '??' },
]

const LABELS = ['Rumah', 'Kantor', 'Lainnya']

const emptyAddress = {
  label: 'Rumah',
  recipient_name: '',
  phone: '',
  address: '',
  city: '',
  province: 'Jawa Timur',
  postal_code: '',
  is_default: false,
}

export default function CheckoutScreen() {
  const nav = useNavigation<Nav>()
  const route = useRoute<any>()
  const buyNow = route.params?.buyNow as { id: string; name: string; price: number; image: string; stock: number; qty: number } | undefined
  const { items, removeItem } = useCart()
  const { user } = useAuth()
  const buyNowQty = Number.isFinite(Number(buyNow?.qty)) && Number(buyNow?.qty) > 0 ? Math.floor(Number(buyNow?.qty)) : 1
  const buyNowStock = Number.isFinite(Number(buyNow?.stock)) && Number(buyNow?.stock) >= 0 ? Math.floor(Number(buyNow?.stock)) : 0
  const buyNowValid = !!buyNow && buyNowStock > 0

  const [loading, setLoading] = useState(false)
  const [addresses, setAddresses] = useState<UserAddress[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerMode, setPickerMode] = useState<'list' | 'form'>('list')
  const [addrForm, setAddrForm] = useState(emptyAddress)
  const [savingAddress, setSavingAddress] = useState(false)
  const [showProvince, setShowProvince] = useState(false)

  const [payment, setPayment] = useState('shopeepay')
  const [pendingPayment, setPendingPayment] = useState('shopeepay')
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [notes, setNotes] = useState('')

  const [unselected, setUnselected] = useState<string[]>([])
  const cartSelectedItems = items.filter(i => !unselected.includes(i.product_id))
  const selectedItems = buyNow
    ? (buyNowValid ? [{ id: `buy-now-${buyNow.id}`, user_id: user?.id ?? '', product_id: buyNow.id, quantity: Math.min(buyNowQty, buyNowStock), created_at: '', updated_at: '', product: { id: buyNow.id, category_id: '', name: buyNow.name, slug: '', description: '', price: buyNow.price, original_price: null, stock: buyNowStock, images: [buyNow.image], specifications: {}, brand: '', sku: null, is_featured: false, is_active: true, rating: 0, review_count: 0, created_at: '', updated_at: '' } as any }] : [])
    : cartSelectedItems
  const allSelected = unselected.length === 0
  const total = selectedItems.reduce((s, i) => s + i.product.price * i.quantity, 0)
  const shipping = shippingCost(total)

  const toggleItem = (productId: string) =>
    setUnselected(prev => prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId])
  const toggleAll = () => setUnselected(allSelected ? items.map(i => i.product_id) : [])
  const selectedAddress = addresses.find(a => a.id === selectedId) ?? null
  const eta = selectedAddress ? estimateDelivery(selectedAddress.province, selectedAddress.city) : '2 - 3 hari'
  const paymentMeta = paymentMethods.find(m => m.id === payment) ?? paymentMethods[0]

  const loadAddresses = useCallback(async () => {
    if (!user) return
    const { data } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
    const list = (data ?? []) as UserAddress[]
    setAddresses(list)
    setSelectedId(prev =>
      prev && list.some(a => a.id === prev) ? prev : list.find(a => a.is_default)?.id ?? list[0]?.id ?? null
    )
  }, [user])

  useEffect(() => {
    loadAddresses()
  }, [loadAddresses])

  const openPicker = () => {
    if (!user) {
      Alert.alert('Login Diperlukan', 'Masuk dulu untuk mengatur alamat pengiriman.', [
        { text: 'Batal', style: 'cancel' },
        { text: 'Masuk', onPress: () => nav.navigate('Login') },
      ])
      return
    }
    if (addresses.length === 0) {
      setAddrForm(emptyAddress)
      setPickerMode('form')
    } else {
      setPickerMode('list')
    }
    setPickerOpen(true)
  }

  const setAddrField = (k: keyof typeof emptyAddress, v: string | boolean) =>
    setAddrForm(f => ({ ...f, [k]: v }))

  const saveAddress = async () => {
    if (!user) return
    if (!addrForm.recipient_name.trim() || !addrForm.phone.trim() || !addrForm.address.trim() || !addrForm.city.trim()) {
      return Alert.alert('Perhatian', 'Nama penerima, telepon, alamat, dan kota wajib diisi')
    }
    setSavingAddress(true)
    const payload = {
      user_id: user.id,
      label: addrForm.label || null,
      recipient_name: addrForm.recipient_name.trim(),
      phone: addrForm.phone.trim(),
      address: addrForm.address.trim(),
      city: addrForm.city.trim(),
      province: addrForm.province,
      postal_code: addrForm.postal_code.trim() || null,
      is_default: addrForm.is_default,
    }

    let res = await supabase.from('user_addresses').insert(payload).select().single()
    // Kolom province baru ada setelah migration 007 dijalankan
    if (res.error && (res.error.code === 'PGRST204' || res.error.code === '42703')) {
      const { province: _province, ...legacy } = payload
      res = await supabase.from('user_addresses').insert(legacy).select().single()
    }
    setSavingAddress(false)

    if (res.error || !res.data) {
      Alert.alert('Gagal', 'Alamat tidak bisa disimpan')
      return
    }
    const created = res.data as UserAddress
    await loadAddresses()
    setSelectedId(created.id)
    setPickerOpen(false)
  }

  const handleOrder = async () => {
    if (selectedItems.length === 0) {
      return Alert.alert('Pilih Produk', 'Centang minimal satu produk yang mau dibeli.')
    }
    if (!user) {
      Alert.alert('Login Diperlukan', 'Masuk dulu untuk membuat pesanan. Keranjangmu tetap tersimpan.', [
        { text: 'Batal', style: 'cancel' },
        { text: 'Masuk', onPress: () => nav.navigate('Login') },
      ])
      return
    }
    if (!selectedAddress) {
      return Alert.alert('Alamat Diperlukan', 'Tambahkan alamat pengiriman dulu.', [
        { text: 'Nanti', style: 'cancel' },
        { text: 'Tambah Alamat', onPress: openPicker },
      ])
    }
    setLoading(true)
    try {
      // Pembuatan pesanan dilakukan di server (RPC) supaya harga, ongkir,
      // stok, dan total dihitung ulang dari database — bukan dari client.
      // orders + order_items dibuat dalam satu transaksi.
      const { error } = await supabase.rpc('create_order', {
        p_items: selectedItems.map(i => ({
          product_id: i.product_id,
          quantity: i.quantity,
        })),
        p_shipping_name: selectedAddress.recipient_name,
        p_shipping_phone: selectedAddress.phone,
        p_shipping_address: selectedAddress.address,
        p_shipping_city: selectedAddress.city,
        p_shipping_postal: selectedAddress.postal_code,
        p_payment_method: payment,
        p_notes: notes || null,
        p_estimated_delivery: estimateDelivery(selectedAddress.province, selectedAddress.city),
      })
      if (error) throw error
      if (!buyNow) {
        await Promise.all(selectedItems.map(i => removeItem(i.product_id)))
      }
      Alert.alert(
        'Pesanan Berhasil!',
        `Pesananmu sedang diproses. Estimasi tiba ${estimateDelivery(selectedAddress.province, selectedAddress.city)}.\nTerima kasih sudah belanja di ElektroMart.`,
        [{ text: 'Lihat Pesanan', onPress: () => nav.navigate('Orders') }]
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal membuat pesanan.'
      Alert.alert('Gagal', message)
    } finally {
      setLoading(false)
    }
  }

  if (buyNow && !buyNowValid) {
    return (
      <View style={styles.emptyWrap}>
        <Ionicons name="alert-circle-outline" size={60} color="#d1d5db" />
        <Text style={styles.emptyTitle}>Produk tidak bisa dibeli</Text>
        <Text style={styles.emptySub}>Produk tidak tersedia atau stok habis.</Text>
        <TouchableOpacity style={styles.emptyBtn} onPress={() => nav.navigate('Tabs', { screen: 'Products' })}>
          <Text style={styles.emptyBtnText}>Kembali Belanja</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (!buyNow && items.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <Ionicons name="cart-outline" size={60} color="#d1d5db" />
        <Text style={styles.emptyTitle}>Keranjang masih kosong</Text>
        <Text style={styles.emptySub}>Tambahkan produk dulu sebelum checkout.</Text>
        <TouchableOpacity style={styles.emptyBtn} onPress={() => nav.navigate('Tabs', { screen: 'Products' })}>
          <Text style={styles.emptyBtnText}>Mulai Belanja</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {!user && (
          <View style={[styles.card, styles.guestCard]}>
            <Text style={styles.guestText}>
              Kamu menjelajah sebagai tamu. Keranjang tetap tersimpan — masuk untuk membuat pesanan.
            </Text>
            <TouchableOpacity style={styles.guestBtn} onPress={() => nav.navigate('Login')}>
              <Text style={styles.guestBtnText}>Masuk</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Alamat Pengiriman */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="location" size={17} color="#ee4d2d" />
              <Text style={styles.cardTitle}>Alamat Pengiriman</Text>
            </View>
            {selectedAddress && (
              <TouchableOpacity onPress={openPicker}>
                <Text style={styles.link}>Ubah</Text>
              </TouchableOpacity>
            )}
          </View>
          {selectedAddress ? (
            <View style={styles.addressRow}>
              <View style={styles.addressIcon}>
                <Ionicons name="location" size={16} color="#ee4d2d" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.addressName}>
                  {selectedAddress.recipient_name}
                  <Text style={styles.addressPhone}>  {selectedAddress.phone}</Text>
                </Text>
                <Text style={styles.addressText}>
                  {selectedAddress.address}, {selectedAddress.city}
                  {selectedAddress.province ? `, ${selectedAddress.province}` : ''}
                  {selectedAddress.postal_code ? ` ${selectedAddress.postal_code}` : ''}
                </Text>
                <View style={styles.badgeRow}>
                  <View style={styles.labelBadge}>
                    <Text style={styles.labelBadgeText}>{selectedAddress.label ?? 'Alamat'}</Text>
                  </View>
                  {selectedAddress.is_default && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultBadgeText}>Utama</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          ) : (
            <TouchableOpacity style={styles.addAddressBtn} onPress={openPicker}>
              <Ionicons name="add" size={18} color="#9ca3af" />
              <Text style={styles.addAddressText}>Tambah Alamat Pengiriman</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Produk Dipesan */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Produk Dipesan</Text>
            <TouchableOpacity style={styles.selectAllRow} onPress={toggleAll}>
              <Ionicons
                name={allSelected ? 'checkbox' : 'square-outline'}
                size={18}
                color={allSelected ? '#ee4d2d' : '#9ca3af'}
              />
              <Text style={styles.selectAllText}>Pilih Semua</Text>
            </TouchableOpacity>
          </View>
          {items.map(item => {
            const checked = buyNow ? true : !unselected.includes(item.product_id)
            return (
              <TouchableOpacity
                key={item.product_id}
                style={styles.productRow}
                activeOpacity={0.7}
                onPress={() => toggleItem(item.product_id)}
              >
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={checked ? '#ee4d2d' : '#9ca3af'}
                />
                <Image
                  source={{ uri: item.product.images[0] ?? 'https://via.placeholder.com/80' }}
                  style={[styles.productImage, !checked && styles.productDim]}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.productName, !checked && styles.productDim]} numberOfLines={2}>{item.product.name}</Text>
                  <Text style={styles.productQty}>x{item.quantity}</Text>
                </View>
                <Text style={[styles.productPrice, !checked && styles.productDim]}>{formatRupiah(item.product.price * item.quantity)}</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {/* Opsi Pengiriman */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="car" size={17} color="#ee4d2d" />
            <Text style={styles.cardTitle}>Opsi Pengiriman</Text>
          </View>
          <View style={styles.shippingBox}>
            <View style={{ flex: 1 }}>
              <Text style={styles.shippingName}>Reguler</Text>
              <Text style={styles.shippingDesc}>Estimasi tiba {eta} • JNE / J&T / SiCepat</Text>
            </View>
            <Text style={shipping === 0 ? styles.free : styles.shippingPrice}>
              {shipping === 0 ? 'GRATIS' : formatRupiah(shipping)}
            </Text>
          </View>
        </View>

        {/* Pesan */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="chatbubble-ellipses" size={17} color="#ee4d2d" />
            <Text style={styles.cardTitle}>Pesan untuk Penjual</Text>
          </View>
          <TextInput
            style={[styles.input, { marginTop: 10 }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Tinggalkan pesan (opsional)"
            placeholderTextColor="#9ca3af"
          />
        </View>

        {/* Metode Pembayaran */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="card" size={17} color="#ee4d2d" />
              <Text style={styles.cardTitle}>Metode Pembayaran</Text>
            </View>
            <TouchableOpacity onPress={() => { setPendingPayment(payment); setPaymentOpen(true) }}>
              <Text style={styles.link}>Ubah</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.paymentRow}
            onPress={() => { setPendingPayment(payment); setPaymentOpen(true) }}
          >
            <Text style={styles.paymentIcon}>{paymentMeta.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.paymentLabel}>{paymentMeta.label}</Text>
              <Text style={styles.paymentDesc}>{paymentMeta.desc}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* Ringkasan */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Ringkasan Pesanan</Text>
          <View style={[styles.summaryRow, { marginTop: 10 }]}>
            <Text style={styles.summaryLabel}>Subtotal produk</Text>
            <Text style={styles.summaryVal}>{formatRupiah(total)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total ongkos kirim</Text>
            <Text style={[styles.summaryVal, shipping === 0 && styles.free]}>{shipping === 0 ? 'GRATIS' : formatRupiah(shipping)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Pembayaran</Text>
            <Text style={styles.totalVal}>{formatRupiah(total + shipping)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bar total ala Shopee */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>Total Pembayaran</Text>
          <Text style={styles.bottomTotal}>{formatRupiah(total + shipping)}</Text>
        </View>
        <TouchableOpacity style={[styles.orderBtn, selectedItems.length === 0 && styles.orderBtnDisabled]} onPress={handleOrder} disabled={loading || selectedItems.length === 0}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.orderBtnText}>Buat Pesanan</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Sheet alamat */}
      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => !savingAddress && setPickerOpen(false)}>
        <View style={styles.sheetOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {pickerMode === 'list' ? 'Pilih Alamat Pengiriman' : 'Tambah Alamat Baru'}
              </Text>
              <TouchableOpacity onPress={() => setPickerOpen(false)} disabled={savingAddress}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {pickerMode === 'list' ? (
              <>
                <ScrollView style={{ maxHeight: 380 }}>
                  {addresses.map(address => (
                    <TouchableOpacity
                      key={address.id}
                      style={[styles.addressOption, address.id === selectedId && styles.addressOptionActive]}
                      onPress={() => { setSelectedId(address.id); setPickerOpen(false) }}
                    >
                      <View style={styles.rowBetween}>
                        <Text style={styles.addressOptionName}>{address.recipient_name}</Text>
                        <Text style={styles.addressOptionPhone}>{address.phone}</Text>
                        <View style={{ flex: 1 }} />
                        <View style={styles.labelBadge}>
                          <Text style={styles.labelBadgeText}>{address.label ?? 'Alamat'}</Text>
                        </View>
                        {address.is_default && (
                          <View style={styles.defaultBadge}>
                            <Text style={styles.defaultBadgeText}>Utama</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.addressOptionText}>
                        {address.address}, {address.city}
                        {address.province ? `, ${address.province}` : ''}
                        {address.postal_code ? ` ${address.postal_code}` : ''}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TouchableOpacity
                  style={styles.newAddressBtn}
                  onPress={() => { setAddrForm(emptyAddress); setPickerMode('form') }}
                >
                  <Ionicons name="add" size={16} color="#ee4d2d" />
                  <Text style={styles.newAddressText}>Tambah Alamat Baru</Text>
                </TouchableOpacity>
              </>
            ) : (
              <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView style={{ maxHeight: 480 }}>
                  <Text style={styles.fieldLabel}>Label Alamat</Text>
                  <View style={styles.labelOptions}>
                    {LABELS.map(l => (
                      <TouchableOpacity
                        key={l}
                        style={[styles.labelOption, addrForm.label === l && styles.labelOptionActive]}
                        onPress={() => setAddrField('label', l)}
                      >
                        <Text style={[styles.labelOptionText, addrForm.label === l && styles.labelOptionTextActive]}>{l}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.fieldLabel}>Nama Penerima</Text>
                  <TextInput style={styles.input} value={addrForm.recipient_name} onChangeText={v => setAddrField('recipient_name', v)} placeholder="Nama penerima" placeholderTextColor="#9ca3af" />

                  <Text style={styles.fieldLabel}>Nomor Telepon</Text>
                  <TextInput style={styles.input} value={addrForm.phone} onChangeText={v => setAddrField('phone', v)} placeholder="08xxxxxxxxxx" placeholderTextColor="#9ca3af" keyboardType="phone-pad" />

                  <Text style={styles.fieldLabel}>Alamat Lengkap</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={addrForm.address}
                    onChangeText={v => setAddrField('address', v)}
                    placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan"
                    placeholderTextColor="#9ca3af"
                    multiline
                    numberOfLines={3}
                  />

                  <Text style={styles.fieldLabel}>Kota / Kabupaten</Text>
                  <TextInput style={styles.input} value={addrForm.city} onChangeText={v => setAddrField('city', v)} placeholder="Bojonegoro" placeholderTextColor="#9ca3af" />

                  <Text style={styles.fieldLabel}>Provinsi</Text>
                  <TouchableOpacity style={[styles.input, styles.selectRow]} onPress={() => setShowProvince(true)}>
                    <Text style={styles.selectText}>{addrForm.province}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>

                  <Text style={styles.fieldLabel}>Kode Pos (opsional)</Text>
                  <TextInput style={styles.input} value={addrForm.postal_code} onChangeText={v => setAddrField('postal_code', v)} placeholder="Kode pos" placeholderTextColor="#9ca3af" keyboardType="number-pad" />

                  <TouchableOpacity style={styles.defaultToggle} onPress={() => setAddrField('is_default', !addrForm.is_default)}>
                    <Ionicons
                      name={addrForm.is_default ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={addrForm.is_default ? '#ee4d2d' : '#9ca3af'}
                    />
                    <Text style={styles.defaultToggleText}>Jadikan alamat utama</Text>
                  </TouchableOpacity>
                </ScrollView>

                <View style={styles.sheetActions}>
                  {addresses.length > 0 && (
                    <TouchableOpacity style={styles.backBtn} onPress={() => setPickerMode('list')} disabled={savingAddress}>
                      <Text style={styles.backBtnText}>Kembali</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={[styles.saveBtn, savingAddress && { opacity: 0.5 }]} onPress={saveAddress} disabled={savingAddress}>
                    <Text style={styles.saveBtnText}>{savingAddress ? 'Menyimpan...' : 'Simpan Alamat'}</Text>
                  </TouchableOpacity>
                </View>
              </KeyboardAvoidingView>
            )}
          </View>
        </View>
      </Modal>

      {/* Sheet provinsi */}
      <Modal visible={showProvince} transparent animationType="fade" onRequestClose={() => setShowProvince(false)}>
        <View style={styles.sheetOverlay}>
          <View style={styles.provinceCard}>
            <Text style={styles.sheetTitle}>Pilih Provinsi</Text>
            <ScrollView style={{ maxHeight: 380, marginTop: 8 }}>
              {PROVINCES.map(p => (
                <TouchableOpacity
                  key={p}
                  style={styles.provinceOption}
                  onPress={() => { setAddrField('province', p); setShowProvince(false) }}
                >
                  <Text style={[styles.provinceOptionText, addrForm.province === p && styles.provinceOptionActive]}>{p}</Text>
                  {addrForm.province === p && <Ionicons name="checkmark" size={16} color="#ee4d2d" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.provinceClose} onPress={() => setShowProvince(false)}>
              <Text style={styles.provinceCloseText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Sheet metode pembayaran ala Shopee */}
      <Modal visible={paymentOpen} transparent animationType="slide" onRequestClose={() => setPaymentOpen(false)}>
        <View style={styles.sheetOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Pilih Metode Pembayaran</Text>
              <TouchableOpacity onPress={() => setPaymentOpen(false)}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 420 }}>
              {paymentMethods.map(m => (
                <TouchableOpacity key={m.id} style={styles.paymentOption} onPress={() => setPendingPayment(m.id)}>
                  <Text style={styles.paymentIcon}>{m.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.paymentLabel}>{m.label}</Text>
                    <Text style={styles.paymentDesc}>{m.desc}</Text>
                  </View>
                  <View style={[styles.radioOuter, pendingPayment === m.id && styles.radioOuterActive]}>
                    {pendingPayment === m.id && <View style={styles.radioInner} />}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.chooseBtn}
              onPress={() => { setPayment(pendingPayment); setPaymentOpen(false) }}
            >
              <Text style={styles.chooseBtnText}>Pilih Metode Pembayaran</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { padding: 12, gap: 8, paddingBottom: 24 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 14 },
  guestCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  guestText: { flex: 1, color: '#6b7280', fontSize: 12, lineHeight: 17 },
  guestBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingHorizontal: 14, paddingVertical: 8 },
  guestBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 },
  cardTitle: { color: '#111', fontWeight: '700', fontSize: 14 },
  cardSub: { color: '#9ca3af', fontSize: 12 },
  selectAllRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  selectAllText: { color: '#374151', fontSize: 12, fontWeight: '600' },
  link: { color: '#ee4d2d', fontWeight: '700', fontSize: 13 },
  addressRow: { flexDirection: 'row', gap: 10 },
  addressIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#fff5f5', alignItems: 'center', justifyContent: 'center' },
  addressName: { color: '#111', fontSize: 13, fontWeight: '700' },
  addressPhone: { color: '#6b7280', fontSize: 12, fontWeight: '400' },
  addressText: { color: '#4b5563', fontSize: 12, lineHeight: 18, marginTop: 2 },
  badgeRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  labelBadge: { backgroundColor: '#ee4d2d15', borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2 },
  labelBadgeText: { color: '#ee4d2d', fontSize: 10, fontWeight: '700' },
  defaultBadge: { backgroundColor: '#10b98115', borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2 },
  defaultBadgeText: { color: '#10b981', fontSize: 10, fontWeight: '700' },
  addAddressBtn: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#d1d5db', borderRadius: 8, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  addAddressText: { color: '#6b7280', fontSize: 13, fontWeight: '600' },
  productRow: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f9fafb' },
  productDim: { opacity: 0.45 },
  productImage: { width: 52, height: 52, borderRadius: 8, backgroundColor: '#f3f4f6' },
  productName: { color: '#111', fontSize: 12, fontWeight: '600', lineHeight: 17 },
  productQty: { color: '#9ca3af', fontSize: 11, marginTop: 2 },
  productPrice: { color: '#111', fontSize: 12, fontWeight: '700' },
  shippingBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ee4d2d', borderRadius: 8, padding: 12, gap: 8 },
  shippingName: { color: '#111', fontSize: 13, fontWeight: '600' },
  shippingDesc: { color: '#6b7280', fontSize: 11, marginTop: 2 },
  shippingPrice: { color: '#111', fontSize: 13, fontWeight: '600' },
  free: { color: '#10b981', fontWeight: '700' },
  input: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#111' },
  textArea: { minHeight: 64, textAlignVertical: 'top' },
  selectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { color: '#111', fontSize: 13 },
  paymentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12 },
  paymentIcon: { fontSize: 22 },
  paymentLabel: { color: '#111', fontSize: 13, fontWeight: '600' },
  paymentDesc: { color: '#6b7280', fontSize: 11, marginTop: 1 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  summaryLabel: { color: '#6b7280', fontSize: 12 },
  summaryVal: { color: '#374151', fontSize: 12 },
  totalRow: { borderTopWidth: 1, borderTopColor: '#f3f4f6', marginTop: 4, paddingTop: 10 },
  totalLabel: { color: '#111', fontWeight: '700', fontSize: 13 },
  totalVal: { color: '#ee4d2d', fontWeight: '800', fontSize: 15 },
  bottomBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  bottomLabel: { color: '#6b7280', fontSize: 11 },
  bottomTotal: { color: '#ee4d2d', fontSize: 17, fontWeight: '800' },
  orderBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingHorizontal: 22, paddingVertical: 13, minWidth: 130, alignItems: 'center' },
  orderBtnDisabled: { backgroundColor: '#f3b2a2' },
  orderBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  sheetOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 14, borderTopRightRadius: 14, padding: 16, paddingBottom: 24 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sheetTitle: { color: '#111', fontWeight: '800', fontSize: 15 },
  addressOption: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, marginBottom: 8 },
  addressOptionActive: { borderColor: '#ee4d2d', backgroundColor: '#fff8f7' },
  addressOptionName: { color: '#111', fontSize: 13, fontWeight: '700' },
  addressOptionPhone: { color: '#6b7280', fontSize: 11, marginLeft: 6 },
  addressOptionText: { color: '#4b5563', fontSize: 12, lineHeight: 17, marginTop: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  newAddressBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderStyle: 'dashed', borderColor: '#d1d5db', borderRadius: 8, paddingVertical: 12, marginTop: 4 },
  newAddressText: { color: '#ee4d2d', fontSize: 13, fontWeight: '700' },
  fieldLabel: { color: '#374151', fontSize: 12, fontWeight: '600', marginTop: 10, marginBottom: 5 },
  labelOptions: { flexDirection: 'row', gap: 8 },
  labelOption: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 7 },
  labelOptionActive: { borderColor: '#ee4d2d', backgroundColor: '#ee4d2d10' },
  labelOptionText: { color: '#6b7280', fontWeight: '500', fontSize: 12 },
  labelOptionTextActive: { color: '#ee4d2d', fontWeight: '700' },
  defaultToggle: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  defaultToggleText: { color: '#374151', fontSize: 13 },
  sheetActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 },
  backBtn: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 6, paddingHorizontal: 16, paddingVertical: 11 },
  backBtnText: { color: '#6b7280', fontWeight: '700', fontSize: 13 },
  saveBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingHorizontal: 18, paddingVertical: 11 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  provinceCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, margin: 24 },
  provinceOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  provinceOptionText: { color: '#374151', fontSize: 13 },
  provinceOptionActive: { color: '#ee4d2d', fontWeight: '700' },
  provinceClose: { marginTop: 10, paddingVertical: 11, alignItems: 'center', backgroundColor: '#f9fafb', borderRadius: 6 },
  provinceCloseText: { color: '#6b7280', fontWeight: '600', fontSize: 13 },
  paymentOption: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#d1d5db', alignItems: 'center', justifyContent: 'center' },
  radioOuterActive: { borderColor: '#ee4d2d' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#ee4d2d' },
  chooseBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  chooseBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  emptyWrap: { flex: 1, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#374151' },
  emptySub: { fontSize: 13, color: '#9ca3af', textAlign: 'center' },
  emptyBtn: { backgroundColor: '#ee4d2d', borderRadius: 8, paddingVertical: 12, paddingHorizontal: 32, marginTop: 8 },
  emptyBtnText: { color: '#fff', fontWeight: '700' },
})
