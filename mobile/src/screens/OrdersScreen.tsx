import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import type { Order } from '@/types/database'

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

const statusConfig: Record<string, { label: string; color: string; icon: string }> = {
  pending:    { label: 'Menunggu',   color: '#f59e0b', icon: 'time-outline' },
  paid:       { label: 'Dibayar',   color: '#3b82f6', icon: 'checkmark-circle-outline' },
  processing: { label: 'Diproses', color: '#ee4d2d', icon: 'cog-outline' },
  shipped:    { label: 'Dikirim',   color: '#06b6d4', icon: 'car-outline' },
  delivered:  { label: 'Diterima',  color: '#10b981', icon: 'checkmark-done-outline' },
  cancelled:  { label: 'Dibatalkan',color: '#ef4444', icon: 'close-circle-outline' },
}

const tabs = ['Semua', 'Menunggu', 'Diproses', 'Dikirim', 'Diterima']

export default function OrdersScreen() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('Semua')

  useEffect(() => {
    if (!user) return
    const load = () => {
      supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .then(({ data }) => {
          setOrders((data as Order[]) ?? [])
          setLoading(false)
        })
    }
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [user])

  const filtered = activeTab === 'Semua'
    ? orders
    : orders.filter(o => {
        const s = statusConfig[o.status]
        return s?.label === activeTab
      })

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsBar} contentContainerStyle={styles.tabsContent}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color="#ee4d2d" style={{ marginTop: 40 }} />
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="receipt-outline" size={60} color="#d1d5db" />
          <Text style={styles.emptyTitle}>Belum Ada Pesanan</Text>
          <Text style={styles.emptySub}>Pesanan kamu akan muncul di sini</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {filtered.map(order => {
            const status = statusConfig[order.status] ?? statusConfig.pending
            return (
              <View key={order.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.orderIdRow}>
                    <Ionicons name="storefront-outline" size={14} color="#9ca3af" />
                    <Text style={styles.orderId}>ElektroMart</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: status.color + '20' }]}>
                    <Ionicons name={status.icon as 'time-outline'} size={12} color={status.color} />
                    <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={14} color="#9ca3af" />
                    <Text style={styles.infoText}>{order.shipping_name} · {order.shipping_city}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="card-outline" size={14} color="#9ca3af" />
                    <Text style={styles.infoText}>{order.payment_method}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="calendar-outline" size={14} color="#9ca3af" />
                    <Text style={styles.infoText}>
                      {new Date(order.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Text>
                  </View>
                  {order.estimated_delivery ? (
                    <View style={styles.infoRow}>
                      <Ionicons name="time-outline" size={14} color="#ee4d2d" />
                      <Text style={[styles.infoText, styles.etaText]}>Estimasi tiba: {order.estimated_delivery}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.footerLabel}>Total Pembayaran</Text>
                    <Text style={styles.footerTotal}>{formatRupiah(order.total_amount)}</Text>
                  </View>
                  <TouchableOpacity style={styles.detailBtn}>
                    <Text style={styles.detailBtnText}>Detail</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )
          })}
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  tabsBar: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', maxHeight: 46 },
  tabsContent: { paddingHorizontal: 12, gap: 4 },
  tab: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: '#ee4d2d' },
  tabText: { color: '#9ca3af', fontSize: 13, fontWeight: '500' },
  tabTextActive: { color: '#ee4d2d', fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32 },
  emptyTitle: { color: '#374151', fontSize: 16, fontWeight: '700' },
  emptySub: { color: '#9ca3af', fontSize: 13 },
  list: { padding: 12, gap: 10 },
  card: { backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  orderIdRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  orderId: { color: '#374151', fontSize: 13, fontWeight: '600' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardBody: { padding: 14, gap: 6 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoText: { color: '#6b7280', fontSize: 13 },
  etaText: { color: '#ee4d2d', fontWeight: '600' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6', backgroundColor: '#fafafa' },
  footerLabel: { color: '#9ca3af', fontSize: 11 },
  footerTotal: { color: '#ee4d2d', fontWeight: '800', fontSize: 15 },
  detailBtn: { borderWidth: 1, borderColor: '#ee4d2d', borderRadius: 4, paddingHorizontal: 14, paddingVertical: 7 },
  detailBtnText: { color: '#ee4d2d', fontWeight: '600', fontSize: 12 },
})
