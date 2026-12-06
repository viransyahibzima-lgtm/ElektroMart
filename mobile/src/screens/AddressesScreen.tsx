import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import type { StackNavigationProp } from '@react-navigation/stack'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { PROVINCES } from '@/lib/shipping'
import type { RootStackParamList } from '@/navigation/AppNavigator'
import type { UserAddress } from '@/types/database'

type Nav = StackNavigationProp<RootStackParamList>

const LABELS = ['Rumah', 'Kantor', 'Lainnya']

export default function AddressesScreen() {
  const nav = useNavigation<Nav>()
  const { user } = useAuth()

  const [addresses, setAddresses] = useState<UserAddress[]>([])
  const [loading, setLoading] = useState(true)
  const [modalVisible, setModalVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<UserAddress | null>(null)
  const [label, setLabel] = useState('Rumah')
  const [recipientName, setRecipientName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [province, setProvince] = useState('Jawa Timur')
  const [showProvince, setShowProvince] = useState(false)
  const [postalCode, setPostalCode] = useState('')
  const [isDefault, setIsDefault] = useState(false)

  const resetForm = () => {
    setEditing(null)
    setLabel('Rumah')
    setRecipientName('')
    setPhone('')
    setAddress('')
    setCity('')
    setProvince('Jawa Timur')
    setPostalCode('')
    setIsDefault(false)
  }

  const openAdd = () => {
    resetForm()
    setModalVisible(true)
  }

  const openEdit = (item: UserAddress) => {
    setEditing(item)
    setLabel(item.label ?? 'Rumah')
    setRecipientName(item.recipient_name)
    setPhone(item.phone)
    setAddress(item.address)
    setCity(item.city)
    setProvince(item.province ?? 'Jawa Timur')
    setPostalCode(item.postal_code ?? '')
    setIsDefault(item.is_default)
    setModalVisible(true)
  }

  const fetchAddresses = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
    if (!error) setAddresses(data ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    fetchAddresses()
  }, [fetchAddresses])

  const validate = () => {
    if (!recipientName.trim()) return 'Nama penerima wajib diisi'
    if (!phone.trim()) return 'Nomor telepon wajib diisi'
    if (!address.trim()) return 'Alamat wajib diisi'
    if (!city.trim()) return 'Kota wajib diisi'
    return null
  }

  const saveAddress = async () => {
    if (!user) return
    const err = validate()
    if (err) {
      Alert.alert('Perhatian', err)
      return
    }
    setSaving(true)
    const payload = {
      user_id: user.id,
      label,
      recipient_name: recipientName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      province,
      postal_code: postalCode.trim() || null,
      is_default: isDefault,
    }

    const save = async (data: Record<string, unknown>) =>
      editing
        ? supabase
            .from('user_addresses')
            .update(data)
            .eq('id', editing.id)
            .eq('user_id', user.id)
        : supabase.from('user_addresses').insert(data)

    let res = await save(payload)
    // Kolom province baru ada setelah migration 007 dijalankan
    if (res.error && (res.error.code === 'PGRST204' || res.error.code === '42703')) {
      const { province: _province, ...legacy } = payload
      res = await save(legacy)
    }
    const error = res.error
    setSaving(false)

    if (error) {
      Alert.alert('Gagal', error.message)
      return
    }
    setModalVisible(false)
    resetForm()
    fetchAddresses()
  }

  const deleteAddress = (item: UserAddress) => {
    Alert.alert('Hapus Alamat', 'Yakin ingin menghapus alamat ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('user_addresses')
            .delete()
            .eq('id', item.id)
            .eq('user_id', user?.id)
          if (error) Alert.alert('Gagal', error.message)
          else fetchAddresses()
        },
      },
    ])
  }

  const setDefault = async (item: UserAddress) => {
    if (!user) return
    // Reset semua dulu, lalu set satu yang dipilih agar tidak ada dua alamat utama
    await supabase
      .from('user_addresses')
      .update({ is_default: false })
      .eq('user_id', user.id)
    const { error } = await supabase
      .from('user_addresses')
      .update({ is_default: true })
      .eq('id', item.id)
      .eq('user_id', user.id)
    if (error) Alert.alert('Gagal', error.message)
    else fetchAddresses()
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <Ionicons name="location-outline" size={48} color="#d1d5db" />
        <Text style={styles.emptyTitle}>Masuk untuk mengelola alamat</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => nav.navigate('Login')}>
          <Text style={styles.primaryBtnText}>Masuk</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.list}>
        {loading ? (
          <ActivityIndicator color="#ee4d2d" style={{ marginTop: 40 }} />
        ) : addresses.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="location-outline" size={60} color="#d1d5db" />
            <Text style={styles.emptyTitle}>Belum Ada Alamat</Text>
            <Text style={styles.emptySub}>Tambahkan alamat pengiriman untuk checkout lebih cepat</Text>
          </View>
        ) : (
          addresses.map(item => (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.labelRow}>
                  <View style={styles.labelBadge}>
                    <Text style={styles.labelText}>{item.label ?? 'Alamat'}</Text>
                  </View>
                  {item.is_default && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>Utama</Text>
                    </View>
                  )}
                </View>
                <View style={styles.cardActions}>
                  <TouchableOpacity onPress={() => openEdit(item)} style={styles.iconBtn}>
                    <Ionicons name="create-outline" size={18} color="#6b7280" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteAddress(item)} style={styles.iconBtn}>
                    <Ionicons name="trash-outline" size={18} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.recipient}>
                {item.recipient_name} · {item.phone}
              </Text>
              <Text style={styles.address}>{item.address}</Text>
              <Text style={styles.city}>
                {item.city}
                {item.province ? `, ${item.province}` : ''}
                {item.postal_code ? ` ${item.postal_code}` : ''}
              </Text>
              {!item.is_default && (
                <TouchableOpacity style={styles.defaultBtn} onPress={() => setDefault(item)}>
                  <Text style={styles.defaultBtnText}>Jadikan Alamat Utama</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={openAdd}>
        <Ionicons name="add" size={24} color="#fff" />
        <Text style={styles.fabText}>Tambah Alamat</Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => {
                setModalVisible(false)
                resetForm()
              }}
            >
              <Ionicons name="close" size={24} color="#374151" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{editing ? 'Ubah Alamat' : 'Tambah Alamat'}</Text>
            <TouchableOpacity onPress={saveAddress} disabled={saving}>
              <Text style={[styles.saveText, saving && { opacity: 0.5 }]}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.form}>
            <Text style={styles.fieldLabel}>Label Alamat</Text>
            <View style={styles.labelOptions}>
              {LABELS.map(l => (
                <TouchableOpacity
                  key={l}
                  style={[styles.labelOption, label === l && styles.labelOptionActive]}
                  onPress={() => setLabel(l)}
                >
                  <Text style={[styles.labelOptionText, label === l && styles.labelOptionTextActive]}>
                    {l}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Nama Penerima</Text>
            <TextInput
              style={styles.input}
              value={recipientName}
              onChangeText={setRecipientName}
              placeholder="Nama penerima"
            />

            <Text style={styles.fieldLabel}>Nomor Telepon</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="08xxxxxxxxxx"
              keyboardType="phone-pad"
            />

            <Text style={styles.fieldLabel}>Alamat Lengkap</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={address}
              onChangeText={setAddress}
              placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan"
              multiline
              numberOfLines={3}
            />

            <Text style={styles.fieldLabel}>Kota/Kabupaten</Text>
            <TextInput style={styles.input} value={city} onChangeText={setCity} placeholder="Kota" />

            <Text style={styles.fieldLabel}>Provinsi</Text>
            <TouchableOpacity style={[styles.input, styles.selectRow]} onPress={() => setShowProvince(true)}>
              <Text style={{ color: '#111', fontSize: 14 }}>{province}</Text>
              <Ionicons name="chevron-down" size={16} color="#6b7280" />
            </TouchableOpacity>

            <Text style={styles.fieldLabel}>Kode Pos (opsional)</Text>
            <TextInput
              style={styles.input}
              value={postalCode}
              onChangeText={setPostalCode}
              placeholder="Kode pos"
              keyboardType="number-pad"
            />

            <TouchableOpacity style={styles.defaultToggle} onPress={() => setIsDefault(v => !v)}>
              <Ionicons
                name={isDefault ? 'checkbox' : 'square-outline'}
                size={22}
                color={isDefault ? '#ee4d2d' : '#9ca3af'}
              />
              <Text style={styles.defaultToggleText}>Jadikan alamat utama</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={showProvince} transparent animationType="fade" onRequestClose={() => setShowProvince(false)}>
        <View style={styles.provinceOverlay}>
          <View style={styles.provinceCard}>
            <Text style={styles.modalTitle}>Pilih Provinsi</Text>
            <ScrollView style={{ maxHeight: 380, marginTop: 8 }}>
              {PROVINCES.map(p => (
                <TouchableOpacity
                  key={p}
                  style={styles.provinceOption}
                  onPress={() => { setProvince(p); setShowProvince(false) }}
                >
                  <Text style={[styles.provinceOptionText, province === p && styles.provinceOptionActive]}>{p}</Text>
                  {province === p && <Ionicons name="checkmark" size={16} color="#ee4d2d" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.provinceClose} onPress={() => setShowProvince(false)}>
              <Text style={styles.provinceCloseText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#374151' },
  emptySub: { fontSize: 13, color: '#9ca3af', textAlign: 'center' },
  primaryBtn: { backgroundColor: '#ee4d2d', borderRadius: 8, paddingVertical: 12, paddingHorizontal: 32, marginTop: 8 },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  list: { padding: 16, paddingBottom: 100, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 6 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  labelRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  labelBadge: { backgroundColor: '#ee4d2d15', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  labelText: { color: '#ee4d2d', fontSize: 12, fontWeight: '700' },
  defaultBadge: { backgroundColor: '#10b98115', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  defaultText: { color: '#10b981', fontSize: 12, fontWeight: '700' },
  cardActions: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 6 },
  recipient: { fontSize: 14, fontWeight: '600', color: '#111' },
  address: { fontSize: 13, color: '#374151', lineHeight: 18 },
  city: { fontSize: 13, color: '#6b7280' },
  defaultBtn: { marginTop: 8, alignSelf: 'flex-start' },
  defaultBtnText: { color: '#ee4d2d', fontSize: 13, fontWeight: '600' },
  fab: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 20,
    backgroundColor: '#ee4d2d',
    borderRadius: 10,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fabText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#111' },
  saveText: { color: '#ee4d2d', fontWeight: '700', fontSize: 15 },
  form: { padding: 16, gap: 8, paddingBottom: 40 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginTop: 8 },
  labelOptions: { flexDirection: 'row', gap: 8 },
  labelOption: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  labelOptionActive: { borderColor: '#ee4d2d', backgroundColor: '#ee4d2d10' },
  labelOptionText: { color: '#6b7280', fontWeight: '500' },
  labelOptionTextActive: { color: '#ee4d2d', fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111',
    backgroundColor: '#fff',
  },
  textArea: { minHeight: 70, textAlignVertical: 'top' },
  selectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  defaultToggle: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  defaultToggleText: { color: '#374151', fontSize: 14 },
  provinceOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  provinceCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  provinceOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  provinceOptionText: { color: '#374151', fontSize: 13 },
  provinceOptionActive: { color: '#ee4d2d', fontWeight: '700' },
  provinceClose: { marginTop: 10, paddingVertical: 11, alignItems: 'center', backgroundColor: '#f9fafb', borderRadius: 6 },
  provinceCloseText: { color: '#6b7280', fontWeight: '600', fontSize: 13 },
})
