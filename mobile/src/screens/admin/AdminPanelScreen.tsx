import React, { useCallback, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import type { StackNavigationProp } from '@react-navigation/stack'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import type { Order, OrderStatus } from '@/types/database'
import type { RootStackParamList } from '@/navigation/AppNavigator'

type Nav = StackNavigationProp<RootStackParamList>

const statusMeta: Record<OrderStatus, { label: string; color: string }> = {
  pending: { label: 'Menunggu', color: '#f59e0b' },
  paid: { label: 'Dibayar', color: '#3b82f6' },
  processing: { label: 'Diproses', color: '#ee4d2d' },
  shipped: { label: 'Dikirim', color: '#06b6d4' },
  delivered: { label: 'Diterima', color: '#10b981' },
  cancelled: { label: 'Dibatalkan', color: '#ef4444' },
}

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

export default function AdminPanelScreen() {
  const nav = useNavigation<Nav>()
  const { signOut } = useAuth()
  const [stats, setStats] = useState({ products: 0, orders: 0, users: 0, pending: 0 })
  const [recent, setRecent] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  const handleLogout = () => {
    Alert.alert('Keluar', 'Yakin ingin keluar dari panel admin?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => { signOut() } },
    ])
  }

  const load = useCallback(async () => {
    const [
      { count: products },
      { count: orders },
      { count: users },
      { count: pending },
      { data: latest },
    ] = await Promise.all([
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('orders').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(5),
    ])
    setStats({ products: products ?? 0, orders: orders ?? 0, users: users ?? 0, pending: pending ?? 0 })
    setRecent((latest as Order[]) ?? [])
    setLoading(false)
  }, [])

  useFocusEffect(useCallback(() => {
    load()
    const t = setInterval(load, 20000)
    return () => clearInterval(t)
  }, [load]))

  const statCards = [
    { label: 'Total Produk', value: stats.products, icon: 'cube-outline', color: '#ee4d2d', bg: '#ee4d2d15' },
    { label: 'Total Pesanan', value: stats.orders, icon: 'receipt-outline', color: '#10b981', bg: '#10b98115' },
    { label: 'Pengguna', value: stats.users, icon: 'people-outline', color: '#f59e0b', bg: '#f59e0b15' },
    { label: 'Pesanan Baru', value: stats.pending, icon: 'time-outline', color: '#8b5cf6', bg: '#8b5cf615' },
  ] as const

  const links = [
    { label: 'Kelola Pesanan', desc: 'Proses dan ubah status pesanan', icon: 'cart-outline', route: 'AdminOrders' },
    { label: 'Kelola Produk', desc: 'Tambah, ubah, hapus produk', icon: 'cube-outline', route: 'AdminProducts' },
    { label: 'Konten Beranda', desc: 'Atur banner & teks beranda', icon: 'image-outline', route: 'AdminContent' },
    { label: 'Kelola Pengguna', desc: 'Lihat daftar pengguna', icon: 'people-outline', route: 'AdminUsers' },
  ] as const

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ee4d2d" />
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.pageTitle}>Ringkasan Toko</Text>
          <Text style={styles.pageSub}>Kelola ElektroMart</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={14} color="#ef4444" />
          <Text style={styles.logoutBtnText}>Keluar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        {statCards.map(card => (
          <View key={card.label} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: card.bg }]}>
              <Ionicons name={card.icon} size={18} color={card.color} />
            </View>
            <Text style={styles.statValue}>{card.value}</Text>
            <Text style={styles.statLabel}>{card.label}</Text>
          </View>
        ))}
      </View>

      {links.map(link => (
        <TouchableOpacity
          key={link.label}
          style={styles.linkCard}
          onPress={() => nav.navigate(link.route)}
        >
          <View style={styles.linkIcon}>
            <Ionicons name={link.icon} size={20} color="#ee4d2d" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.linkLabel}>{link.label}</Text>
            <Text style={styles.linkDesc}>{link.desc}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
        </TouchableOpacity>
      ))}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pesanan Terbaru</Text>
        <TouchableOpacity onPress={() => nav.navigate('AdminOrders')}>
          <Text style={styles.sectionLink}>Lihat Semua</Text>
        </TouchableOpacity>
      </View>

      {recent.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Belum ada pesanan</Text>
        </View>
      ) : (
        recent.map(order => {
          const meta = statusMeta[order.status]
          return (
            <View key={order.id} style={styles.orderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
                <Text style={styles.orderInfo}>{order.shipping_name} • {order.shipping_city}</Text>
              </View>
              <View style={styles.orderRight}>
                <Text style={styles.orderTotal}>{formatRupiah(order.total_amount)}</Text>
                <View style={[styles.statusChip, { backgroundColor: meta.color + '20' }]}>
                  <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
                </View>
              </View>
            </View>
          )
        })
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' },
  content: { padding: 12, gap: 10, paddingBottom: 24 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2, paddingVertical: 4 },
  pageTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  pageSub: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 8 },
  logoutBtnText: { color: '#ef4444', fontSize: 12, fontWeight: '700' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '48%', flexGrow: 1, backgroundColor: '#fff', borderRadius: 10, padding: 14 },
  statIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statValue: { fontSize: 22, fontWeight: '800', color: '#111' },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 10, padding: 14 },
  linkIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#ee4d2d15', alignItems: 'center', justifyContent: 'center' },
  linkLabel: { fontSize: 14, fontWeight: '700', color: '#111' },
  linkDesc: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, paddingHorizontal: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#111' },
  sectionLink: { fontSize: 12, fontWeight: '600', color: '#ee4d2d' },
  emptyCard: { backgroundColor: '#fff', borderRadius: 10, padding: 20, alignItems: 'center' },
  emptyText: { color: '#9ca3af', fontSize: 13 },
  orderRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, padding: 14, gap: 10 },
  orderId: { fontSize: 13, fontWeight: '700', color: '#111' },
  orderInfo: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  orderRight: { alignItems: 'flex-end', gap: 4 },
  orderTotal: { fontSize: 13, fontWeight: '800', color: '#ee4d2d' },
  statusChip: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 },
  statusText: { fontSize: 10, fontWeight: '700' },
})
