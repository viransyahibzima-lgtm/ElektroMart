import React, { useCallback, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import type { Notification } from '@/types/database'

export default function NotificationsScreen() {
  const { user } = useAuth()
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100)
    if (!error) setItems((data as Notification[]) ?? [])
    setLoading(false)
    // Dilihat = sudah dibaca
    if (!error) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
    }
  }, [user])

  useFocusEffect(useCallback(() => {
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [load]))

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ee4d2d" />
      </View>
    )
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={items.length === 0 ? styles.emptyWrap : styles.list}
    >
      {items.length === 0 ? (
        <>
          <Ionicons name="notifications-off-outline" size={56} color="#d1d5db" />
          <Text style={styles.emptyTitle}>Belum ada notifikasi</Text>
          <Text style={styles.emptySub}>Update pesananmu akan muncul di sini.</Text>
        </>
      ) : (
        items.map(n => (
          <View key={n.id} style={styles.card}>
            <View style={styles.iconWrap}>
              <Ionicons name="notifications" size={16} color="#ee4d2d" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>{n.title}</Text>
                {!n.is_read && <View style={styles.dot} />}
              </View>
              <Text style={styles.message}>{n.message}</Text>
              <Text style={styles.time}>
                {new Date(n.created_at).toLocaleString('id-ID', {
                  day: 'numeric', month: 'short', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' },
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  emptyWrap: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 32 },
  emptyTitle: { color: '#374151', fontSize: 15, fontWeight: '700' },
  emptySub: { color: '#9ca3af', fontSize: 12, textAlign: 'center' },
  list: { padding: 12, gap: 10, paddingBottom: 24 },
  card: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 10, padding: 14 },
  iconWrap: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#fff5f5', alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { color: '#111', fontSize: 13, fontWeight: '700' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#ee4d2d' },
  message: { color: '#4b5563', fontSize: 12, marginTop: 3, lineHeight: 18 },
  time: { color: '#9ca3af', fontSize: 11, marginTop: 6 },
})
