import React, { useCallback, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, Modal, TextInput } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import type { Profile } from '@/types/database'

export default function AdminUsersScreen() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [editTarget, setEditTarget] = useState<Profile | null>(null)
  const [nameInput, setNameInput] = useState('')
  const [savingName, setSavingName] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    setUsers((data as Profile[]) ?? [])
    setLoading(false)
  }, [])

  useFocusEffect(useCallback(() => {
    load()
    const t = setInterval(load, 20000)
    return () => clearInterval(t)
  }, [load]))

  const deleteUser = async (target: Profile) => {
    const base = (process.env as Record<string, string | undefined>).EXPO_PUBLIC_API_URL
    if (!base) {
      Alert.alert('Konfigurasi', 'EXPO_PUBLIC_API_URL belum diisi di .env')
      return
    }
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      Alert.alert('Sesi habis', 'Silakan masuk ulang sebagai admin.')
      return
    }
    try {
      const res = await fetch(`${base}/api/admin/users/${target.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        Alert.alert('Gagal Menghapus', body.error ?? 'Terjadi kesalahan.')
        return
      }
      setUsers(prev => prev.filter(u => u.id !== target.id))
    } catch {
      Alert.alert('Gagal Menghapus', 'Tidak dapat terhubung ke server admin.')
    }
  }

  const confirmDelete = (target: Profile) => {
    Alert.alert(
      'Hapus Pengguna',
      `Hapus "${target.full_name ?? 'Tanpa nama'}"? Akun dan datanya akan dihapus permanen.`,
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => { deleteUser(target) } },
      ]
    )
  }

  const handleSaveName = async () => {
    if (!editTarget) return
    if (!nameInput.trim()) return Alert.alert('Perhatian', 'Nama tidak boleh kosong')
    setSavingName(true)
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: nameInput.trim(), updated_at: new Date().toISOString() })
      .eq('id', editTarget.id)
    setSavingName(false)
    if (error) {
      Alert.alert('Gagal', 'Nama tidak bisa disimpan')
      return
    }
    setEditTarget(null)
    load()
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ee4d2d" />
      </View>
    )
  }

  return (
    <>
    <ScrollView style={styles.container} contentContainerStyle={styles.list}>
      <Text style={styles.count}>{users.length} pengguna terdaftar</Text>

      {users.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="people-outline" size={56} color="#d1d5db" />
          <Text style={styles.emptyTitle}>Belum ada pengguna</Text>
        </View>
      ) : (
        users.map(user => {
          const initial = (user.full_name ?? '?').trim().charAt(0).toUpperCase()
          const joined = new Date(user.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
          return (
            <View key={user.id} style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.name} numberOfLines={1}>{user.full_name ?? 'Tanpa nama'}</Text>
                  {user.role === 'admin' && (
                    <View style={styles.adminChip}>
                      <Text style={styles.adminChipText}>ADMIN</Text>
                    </View>
                  )}
                </View>
                {user.phone ? <Text style={styles.meta}>{user.phone}</Text> : null}
                <Text style={styles.metaLight}>Bergabung {joined}</Text>
              </View>
              {user.id === currentUser?.id ? (
                <Text style={styles.selfLabel}>Anda</Text>
              ) : (
                <View style={styles.rowActions}>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => { setNameInput(user.full_name ?? ''); setEditTarget(user) }}
                    accessibilityLabel={`Ubah nama ${user.full_name ?? 'pengguna'}`}
                  >
                    <Ionicons name="create-outline" size={16} color="#ee4d2d" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.deleteBtn} onPress={() => confirmDelete(user)} accessibilityLabel={`Hapus ${user.full_name ?? 'pengguna'}`}>
                    <Ionicons name="trash-outline" size={18} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )
        })
      )}
    </ScrollView>

    {/* Modal ubah nama */}
    <Modal visible={Boolean(editTarget)} transparent animationType="fade" onRequestClose={() => !savingName && setEditTarget(null)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Ubah Nama Pengguna</Text>
          <Text style={styles.modalSub}>{editTarget?.full_name ?? 'Tanpa nama'}</Text>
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
              onPress={() => setEditTarget(null)}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' },
  list: { padding: 12, gap: 8, paddingBottom: 24 },
  count: { fontSize: 12, color: '#9ca3af', paddingHorizontal: 2, paddingVertical: 2 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 40 },
  emptyTitle: { color: '#374151', fontSize: 15, fontWeight: '700' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 10, padding: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#ee4d2d15', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#ee4d2d', fontWeight: '800', fontSize: 16 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: '#111' },
  adminChip: { backgroundColor: '#ee4d2d', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
  adminChipText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  meta: { fontSize: 12, color: '#374151', marginTop: 2 },
  metaLight: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
  selfLabel: { fontSize: 11, color: '#9ca3af', fontWeight: '600' },
  deleteBtn: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fef2f2', alignItems: 'center', justifyContent: 'center' },
  rowActions: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  editBtn: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: '#fde68a', backgroundColor: '#fffbeb', alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 32 },
  modalCard: { backgroundColor: '#fff', borderRadius: 12, padding: 20, gap: 10 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#111' },
  modalSub: { fontSize: 12, color: '#9ca3af', marginTop: -4 },
  modalInput: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111', backgroundColor: '#f9fafb' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalCancelBtn: { flex: 1, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  modalCancelText: { color: '#6b7280', fontWeight: '600', fontSize: 14 },
  modalSaveBtn: { flex: 1, backgroundColor: '#ee4d2d', borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  modalSaveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
})
