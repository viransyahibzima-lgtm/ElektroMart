import React, { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert, Image } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import type { StackNavigationProp } from '@react-navigation/stack'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import type { RootStackParamList } from '@/navigation/AppNavigator'

type Nav = StackNavigationProp<RootStackParamList>

export default function LoginScreen() {
  const nav = useNavigation<Nav>()
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  // Admin: NavigationContainer remounts into the admin-only stack automatically
  // once the profile is loaded, so no manual navigation is needed.
  const routeAfterLogin = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (data?.role === 'admin') return
    nav.goBack()
  }

  const handleLogin = async () => {
    if (!email || !password) return Alert.alert('Error', 'Email dan password wajib diisi')
    setLoading(true)
    try {
      await signIn(email, password)
      await routeAfterLogin()
    } catch {
      Alert.alert('Gagal Masuk', 'Email atau password salah')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Logo */}
        <View style={styles.logoWrap}>
          <Image source={require('../../assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
          <Text style={styles.logoText}>ElektroMart</Text>
          <Text style={styles.logoSub}>Masuk untuk melanjutkan belanja</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputWrap}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="email@contoh.com"
              placeholderTextColor="#9ca3af"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          <View style={styles.inputWrap}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passWrap}>
              <TextInput
                style={[styles.input, { paddingRight: 44 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="Minimal 6 karakter"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showPass}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPass(!showPass)}>
                <Ionicons name={showPass ? 'eye-off' : 'eye'} size={20} color="#9ca3af" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={styles.submitBtn} onPress={handleLogin} disabled={loading}>
            <Text style={styles.submitText}>{loading ? 'Memproses...' : 'Masuk'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.regBtn} onPress={() => nav.navigate('Register')}>
            <Text style={styles.regText}>Belum punya akun? <Text style={styles.regLink}>Daftar Sekarang</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { flexGrow: 1, padding: 24 },
  logoWrap: { alignItems: 'center', paddingVertical: 40 },
  logoImage: { width: 84, height: 84, marginBottom: 12 },
  logoText: { fontSize: 26, fontWeight: '800', color: '#ee4d2d' },
  logoSub: { color: '#9ca3af', fontSize: 13, marginTop: 4 },
  form: { backgroundColor: '#fff', borderRadius: 8, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  inputWrap: { marginBottom: 16 },
  label: { color: '#374151', fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 6, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111' },
  passWrap: { position: 'relative' },
  eyeBtn: { position: 'absolute', right: 12, top: 12 },
  submitBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  regBtn: { alignItems: 'center', paddingVertical: 4 },
  regText: { color: '#6b7280', fontSize: 13 },
  regLink: { color: '#ee4d2d', fontWeight: '700' },
})
