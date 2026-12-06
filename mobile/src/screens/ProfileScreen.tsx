import React, { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Alert, TextInput, Modal } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import type { StackNavigationProp } from '@react-navigation/stack'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import type { RootStackParamList } from '@/navigation/AppNavigator'

type Nav = StackNavigationProp<RootStackParamList>
type MenuRoute = keyof RootStackParamList

interface MenuItem {
  icon: string
  label: string
  route: MenuRoute | null
  color: string
}

const menuItems: MenuItem[] = [
  { icon: 'receipt-outline', label: 'Pesanan Saya', route: 'Orders', color: '#ee4d2d' },
  { icon: 'heart-outline', label: 'Wishlist', route: null, color: '#ec4899' },
  { icon: 'star-outline', label: 'Ulasan Saya', route: null, color: '#f59e0b' },
  { icon: 'location-outline', label: 'Alamat Tersimpan', route: 'Addresses', color: '#10b981' },
  { icon: 'notifications-outline', label: 'Notifikasi', route: 'Notifications', color: '#f59e0b' },
  { icon: 'shield-outline', label: 'Keamanan Akun', route: null, color: '#14b8a6' },
  { icon: 'help-circle-outline', label: 'Bantuan', route: null, color: '#0ea5e9' },
  { icon: 'information-circle-outline', label: 'Tentang Aplikasi', route: null, color: '#6b7280' },
]

export default function ProfileScreen() {
  const nav = useNavigation<Nav>()
  const { user, profile, signOut, refreshProfile } = useAuth()
  const [stats, setStats] = useState({ orders: 0, reviews: 0, addresses: 0 })
  const [editNameVisible, setEditNameVisible] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [savingName, setSavingName] = useState(false)

  useEffect(() => {
    if (!user) {
      setStats({ orders: 0, reviews: 0, addresses: 0 })
      return
    }
    let active = true
    Promise.all([
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('reviews').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('user_addresses').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    ]).then(([orders, reviews, addresses]) => {
      if (!active) return
      setStats({
        orders: orders.count ?? 0,
        reviews: reviews.count ?? 0,
        addresses: addresses.count ?? 0,
      })
    })
    return () => { active = false }
  }, [user])

  const items: MenuItem[] = profile?.role === 'admin'
    ? [{ icon: 'shield-checkmark-outline', label: 'Panel Admin', route: 'AdminHome', color: '#ee4d2d' }, ...menuItems]
    : menuItems

  const handleSignOut = () => {
    Alert.alert('Keluar', 'Yakin ingin keluar dari akun?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: signOut },
    ])
  }

  const handleSaveName = async () => {
    if (!nameInput.trim()) return Alert.alert('Perhatian', 'Nama tidak boleh kosong')
    setSavingName(true)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: nameInput.trim(), updated_at: new Date().toISOString() })
      .eq('id', user!.id)
    setSavingName(false)
    if (error) {
      Alert.alert('Gagal', 'Nama tidak bisa disimpan')
      return
    }
    setEditNameVisible(false)
    await refreshProfile()
  }

  if (!user) {
    return (
      <View style={styles.guestContainer}>
        <View style={styles.guestLogo}>
          <Ionicons name="flash" size={40} color="#fff" />
        </View>
        <Text style={styles.guestTitle}>Halo, Selamat Datang!</Text>
        <Text style={styles.guestSub}>Masuk atau daftar untuk pengalaman belanja yang lebih baik</Text>
        <TouchableOpacity style={styles.loginBtn} onPress={() => nav.navigate('Login')}>
          <Text style={styles.loginBtnText}>Masuk</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.regBtn} onPress={() => nav.navigate('Register')}>
          <Text style={styles.regBtnText}>Daftar Akun</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <>
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerGrad}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={32} color="#fff" />
            </View>
            <TouchableOpacity style={styles.avatarEdit}>
              <Ionicons name="camera" size={12} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.userInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>{profile?.full_name ?? user.email}</Text>
              <TouchableOpacity
                onPress={() => { setNameInput(profile?.full_name ?? ''); setEditNameVisible(true) }}
                style={styles.editNameBtn}
                accessibilityLabel="Ubah nama"
              >
                <Ionicons name="create-outline" size={16} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
            </View>
            <Text style={styles.userEmail}>{user.email}</Text>
            {profile?.role === 'admin' && (
              <View style={styles.adminBadge}>
                <Ionicons name="shield-checkmark" size={10} color="#fff" />
                <Text style={styles.adminText}>Admin</Text>
              </View>
            )}
          </View>
        </View>

        {/* Stats */}
        <View style={styles.stats}>
          {[
            { label: 'Pesanan', value: String(stats.orders), icon: 'bag-outline' },
            { label: 'Ulasan', value: String(stats.reviews), icon: 'star-outline' },
            { label: 'Alamat', value: String(stats.addresses), icon: 'location-outline' },
          ].map(s => (
            <View key={s.label} style={styles.statItem}>
              <Ionicons name={s.icon as 'bag-outline'} size={20} color="#ee4d2d" />
              <Text style={styles.statVal}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Menu */}
      <View style={styles.menuSection}>
        {items.map((item, i) => (
          <TouchableOpacity
            key={item.label}
            style={[styles.menuItem, i === items.length - 1 && styles.menuItemLast]}
            onPress={() => item.route ? nav.navigate(item.route as never) : null}
          >
            <View style={[styles.menuIcon, { backgroundColor: item.color + '15' }]}>
              <Ionicons name={item.icon as 'receipt-outline'} size={20} color={item.color} />
            </View>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={16} color="#d1d5db" style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color="#ef4444" />
        <Text style={styles.logoutText}>Keluar dari Akun</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>

    {/* Modal ubah nama */}
    <Modal visible={editNameVisible} transparent animationType="fade" onRequestClose={() => !savingName && setEditNameVisible(false)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Ubah Nama</Text>
          <TextInput
            style={styles.modalInput}
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="Nama lengkap"
            placeholderTextColor="#9ca3af"
            autoFocus
          />
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setEditNameVisible(false)}
              disabled={savingName}
            >
              <Text style={styles.modalCancelText}>Batal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalSaveBtn, savingName && { opacity: 0.6 }]}
              onPress={handleSaveName}
              disabled={savingName}
            >
              <Text style={styles.modalSaveText}>{savingName ? 'Menyimpan...' : 'Simpan'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  </>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  guestContainer: { flex: 1, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', padding: 32 },
  guestLogo: { width: 80, height: 80, backgroundColor: '#ee4d2d', borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  guestTitle: { fontSize: 22, fontWeight: '800', color: '#111', marginBottom: 8 },
  guestSub: { color: '#9ca3af', textAlign: 'center', fontSize: 13, marginBottom: 28, lineHeight: 20 },
  loginBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingVertical: 14, paddingHorizontal: 48, marginBottom: 12 },
  loginBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  regBtn: { borderWidth: 1.5, borderColor: '#ee4d2d', borderRadius: 6, paddingVertical: 13, paddingHorizontal: 48 },
  regBtnText: { color: '#ee4d2d', fontWeight: '700', fontSize: 15 },
  header: { backgroundColor: '#fff', marginBottom: 8 },
  headerGrad: { backgroundColor: '#ee4d2d', padding: 20, paddingTop: 60, flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 64, height: 64, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  avatarEdit: { position: 'absolute', bottom: 0, right: 0, width: 22, height: 22, backgroundColor: '#ee4d2d', borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  userInfo: { flex: 1 },
  userName: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 2 },
  userEmail: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  adminBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start', marginTop: 4 },
  adminText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  stats: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  statItem: { alignItems: 'center', gap: 4 },
  statVal: { color: '#111', fontWeight: '800', fontSize: 16 },
  statLabel: { color: '#9ca3af', fontSize: 11 },
  menuSection: { backgroundColor: '#fff', marginBottom: 8 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f9fafb' },
  menuItemLast: { borderBottomWidth: 0 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { color: '#374151', fontSize: 14, fontWeight: '500' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', paddingVertical: 16, marginHorizontal: 0 },
  logoutText: { color: '#ef4444', fontWeight: '700', fontSize: 14 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editNameBtn: { padding: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 32 },
  modalCard: { backgroundColor: '#fff', borderRadius: 12, padding: 20, gap: 12 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#111', marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111', backgroundColor: '#f9fafb' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalCancelBtn: { flex: 1, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  modalCancelText: { color: '#6b7280', fontWeight: '600', fontSize: 14 },
  modalSaveBtn: { flex: 1, backgroundColor: '#ee4d2d', borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  modalSaveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
})
