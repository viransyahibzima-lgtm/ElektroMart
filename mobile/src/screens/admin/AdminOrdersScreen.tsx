import React, { useCallback, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Modal, Alert, TextInput } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { supabase } from '@/lib/supabase'
import type { Order, OrderStatus } from '@/types/database'

const STATUS_LIST: OrderStatus[] = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled']

function addDays(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

const ETA_PRESETS = [
  { label: 'Besok', value: () => addDays(1) },
  { label: '2 hari', value: () => addDays(2) },
  { label: '3 hari', value: () => addDays(3) },
  { label: '1 minggu', value: () => addDays(7) },
]

const statusMeta: Record<OrderStatus, { label: string; color: string; icon: string }> = {
  pending: { label: 'Menunggu', color: '#f59e0b', icon: 'time-outline' },
  paid: { label: 'Dibayar', color: '#3b82f6', icon: 'card-outline' },
  processing: { label: 'Diproses', color: '#ee4d2d', icon: 'cog-outline' },
  shipped: { label: 'Dikirim', color: '#06b6d4', icon: 'car-outline' },
  delivered: { label: 'Diterima', color: '#10b981', icon: 'checkmark-done-outline' },
  cancelled: { label: 'Dibatalkan', color: '#ef4444', icon: 'close-circle-outline' },
}

const FILTERS: { key: OrderStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'pending', label: 'Baru' },
  { key: 'processing', label: 'Diproses' },
  { key: 'shipped', label: 'Dikirim' },
  { key: 'delivered', label: 'Selesai' },
  { key: 'cancelled', label: 'Batal' },
]

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

export default function AdminOrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [target, setTarget] = useState<Order | null>(null)
  const [saving, setSaving] = useState(false)
  const [etaTarget, setEtaTarget] = useState<Order | null>(null)
  const [etaValue, setEtaValue] = useState('')
  const [etaSaving, setEtaSaving] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false })
    setOrders((data as Order[]) ?? [])
    setLoading(false)
  }, [])

  useFocusEffect(useCallback(() => {
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [load]))

  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter)

  const handleUpdate = async (status: OrderStatus) => {
    if (!target) return
    setSaving(true)
    const { error } = await supabase.from('orders').update({ status }).eq('id', target.id)
    setSaving(false)
    if (error) {
      Alert.alert('Gagal', 'Status pesanan tidak bisa diubah')
      return
    }
    await supabase.from('notifications').insert({
      user_id: target.user_id,
      order_id: target.id,
      title: 'Status Pesanan Diperbarui',
      message: `Pesanan #${target.id.slice(0, 8).toUpperCase()} sekarang berstatus "${statusMeta[status].label}".`,
    })
    setTarget(null)
    load()
  }

  const openEta = (order: Order) => {
    setEtaValue(order.estimated_delivery ?? '')
    setEtaTarget(order)
  }

  const saveEta = async (value: string | null) => {
    if (!etaTarget) return
    setEtaSaving(true)
    const { error } = await supabase.from('orders').update({ estimated_delivery: value }).eq('id', etaTarget.id)
    setEtaSaving(false)
    if (error) {
      Alert.alert('Gagal', 'Estimasi pengiriman tidak bisa disimpan')
      return
    }
    await supabase.from('notifications').insert({
      user_id: etaTarget.user_id,
      order_id: etaTarget.id,
      title: 'Estimasi Pengiriman',
      message: value
        ? `Estimasi tiba pesanan #${etaTarget.id.slice(0, 8).toUpperCase()}: ${value}.`
        : `Estimasi tiba pesanan #${etaTarget.id.slice(0, 8).toUpperCase()} telah dihapus.`,
    })
    setEtaTarget(null)
    load()
  }

  const confirmDelete = (order: Order) => {
    Alert.alert(
      'Hapus Pesanan',
      `Hapus pesanan #${order.id.slice(0, 8).toUpperCase()}? Item pesanan ikut terhapus permanen.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.from('orders').delete().eq('id', order.id)
            if (error) {
              Alert.alert('Gagal', 'Pesanan tidak bisa dihapus')
              return
            }
            load()
          },
        },
      ]
    )
  }

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsBar} contentContainerStyle={styles.tabsContent}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.tab, filter === f.key && styles.tabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.tabText, filter === f.key && styles.tabTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color="#ee4d2d" style={{ marginTop: 40 }} />
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="receipt-outline" size={56} color="#d1d5db" />
          <Text style={styles.emptyTitle}>Tidak ada pesanan</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {filtered.map(order => {
            const meta = statusMeta[order.status]
            return (
              <View key={order.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: meta.color + '20' }]}>
                    <Ionicons name={meta.icon as 'time-outline'} size={12} color={meta.color} />
                    <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.customer}>{order.shipping_name}</Text>
                  <Text style={styles.info}>{order.shipping_address}</Text>
                  <Text style={styles.info}>{order.shipping_city}{order.shipping_postal ? `, ${order.shipping_postal}` : ''}</Text>
                  <Text style={styles.info}>{order.shipping_phone}</Text>
                  <Text style={styles.info}>
                    {new Date(order.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    {order.payment_method ? ` • ${order.payment_method}` : ''}
                  </Text>
                  {order.estimated_delivery ? (
                    <View style={styles.etaRow}>
                      <Ionicons name="calendar-outline" size={13} color="#ee4d2d" />
                      <Text style={styles.etaText}>Estimasi tiba: {order.estimated_delivery}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.total}>{formatRupiah(order.total_amount)}</Text>
                  <View style={styles.footerActions}>
                    <TouchableOpacity style={styles.iconBtn} onPress={() => openEta(order)} accessibilityLabel="Atur estimasi pengiriman">
                      <Ionicons name="calendar-outline" size={16} color="#ee4d2d" />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.iconBtn, styles.iconBtnDanger]} onPress={() => confirmDelete(order)} accessibilityLabel="Hapus pesanan">
                      <Ionicons name="trash-outline" size={16} color="#ef4444" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => setTarget(order)}>
                      <Text style={styles.actionText}>Ubah Status</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )
          })}
        </ScrollView>
      )}

      <Modal visible={Boolean(target)} transparent animationType="fade" onRequestClose={() => setTarget(null)}>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ubah Status Pesanan</Text>
            <Text style={styles.modalSub}>#{target?.id.slice(0, 8).toUpperCase()}</Text>
            {STATUS_LIST.map(status => {
              const meta = statusMeta[status]
              const active = target?.status === status
              return (
                <TouchableOpacity
                  key={status}
                  style={[styles.statusOption, active && { backgroundColor: meta.color + '15' }]}
                  onPress={() => handleUpdate(status)}
                  disabled={saving}
                >
                  <Ionicons name={meta.icon as 'time-outline'} size={18} color={meta.color} />
                  <Text style={[styles.statusOptionText, { color: active ? meta.color : '#374151' }]}>{meta.label}</Text>
                  {active && <Ionicons name="checkmark" size={18} color={meta.color} style={{ marginLeft: 'auto' }} />}
                </TouchableOpacity>
              )
            })}
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setTarget(null)} disabled={saving}>
              <Text style={styles.cancelText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={Boolean(etaTarget)} transparent animationType="fade" onRequestClose={() => setEtaTarget(null)}>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Estimasi Pengiriman</Text>
            <Text style={styles.modalSub}>#{etaTarget?.id.slice(0, 8).toUpperCase()}</Text>

            <TextInput
              style={styles.etaInput}
              value={etaValue}
              onChangeText={setEtaValue}
              placeholder="mis. 5 Des 2026 atau 2-3 hari"
              placeholderTextColor="#9ca3af"
            />

            <View style={styles.presetRow}>
              {ETA_PRESETS.map(p => (
                <TouchableOpacity key={p.label} style={styles.presetChip} onPress={() => setEtaValue(p.value())} disabled={etaSaving}>
                  <Text style={styles.presetText}>{p.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.etaActions}>
              <TouchableOpacity onPress={() => saveEta(null)} disabled={etaSaving || !etaTarget?.estimated_delivery}>
                <Text style={[styles.etaRemove, (!etaTarget?.estimated_delivery) && { color: '#d1d5db' }]}>Hapus estimasi</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.etaSaveBtn, (!etaValue.trim() || etaSaving) && { opacity: 0.5 }]}
                onPress={() => saveEta(etaValue.trim() || null)}
                disabled={!etaValue.trim() || etaSaving}
              >
                <Text style={styles.etaSaveText}>{etaSaving ? 'Menyimpan...' : 'Simpan'}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.cancelBtn} onPress={() => setEtaTarget(null)} disabled={etaSaving}>
              <Text style={styles.cancelText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyTitle: { color: '#374151', fontSize: 15, fontWeight: '700' },
  list: { padding: 12, gap: 10, paddingBottom: 24 },
  card: { backgroundColor: '#fff', borderRadius: 10, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  orderId: { color: '#374151', fontSize: 13, fontWeight: '700' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardBody: { padding: 14, gap: 4 },
  customer: { color: '#111', fontSize: 14, fontWeight: '700' },
  info: { color: '#6b7280', fontSize: 12 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6', backgroundColor: '#fafafa' },
  total: { color: '#ee4d2d', fontWeight: '800', fontSize: 15 },
  actionBtn: { borderWidth: 1, borderColor: '#ee4d2d', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7 },
  actionText: { color: '#ee4d2d', fontWeight: '700', fontSize: 12 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 12, padding: 18, gap: 6 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#111' },
  modalSub: { fontSize: 12, color: '#9ca3af', marginBottom: 6 },
  statusOption: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 8 },
  statusOptionText: { fontSize: 14, fontWeight: '600' },
  cancelBtn: { alignItems: 'center', paddingVertical: 12, marginTop: 6 },
  cancelText: { color: '#6b7280', fontWeight: '700', fontSize: 14 },
  etaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  etaText: { color: '#ee4d2d', fontSize: 12, fontWeight: '600' },
  footerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  iconBtnDanger: { borderColor: '#fecaca', backgroundColor: '#fef2f2' },
  etaInput: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111', marginTop: 8 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  presetChip: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  presetText: { fontSize: 12, color: '#374151', fontWeight: '600' },
  etaActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  etaRemove: { fontSize: 12, fontWeight: '700', color: '#ef4444' },
  etaSaveBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingHorizontal: 18, paddingVertical: 10 },
  etaSaveText: { color: '#fff', fontWeight: '700', fontSize: 13 },
})
