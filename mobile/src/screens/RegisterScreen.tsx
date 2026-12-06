import React, { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert, Image } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { StackNavigationProp } from '@react-navigation/stack'
import { useAuth } from '@/contexts/AuthContext'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import type { RootStackParamList } from '@/navigation/AppNavigator'

type Nav = StackNavigationProp<RootStackParamList>

export default function RegisterScreen() {
  const nav = useNavigation<Nav>()
  const { signUp } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async () => {
    const normalizedName = fullName.trim()
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedName || !normalizedEmail || !password) return Alert.alert('Error', 'Semua field wajib diisi')
    if (password.length < 6) return Alert.alert('Error', 'Password minimal 6 karakter')
    setLoading(true)
    try {
      const result = await signUp(normalizedEmail, password, normalizedName)
      if (result === 'confirmation-email') {
        Alert.alert('Cek Email Kamu', 'Akun berhasil dibuat. Silakan cek email untuk konfirmasi, lalu masuk.', [
          { text: 'OK', onPress: () => nav.navigate('Login') }
        ])
        return
      }
      if (result === 'session-created') {
        Alert.alert('Akun berhasil dibuat', 'Kamu sudah masuk otomatis.')
        return
      }
      if (result === 'account-created') {
        Alert.alert('Akun berhasil dibuat', 'Akun kamu sudah dibuat. Silakan masuk dengan email dan password kamu.', [
          { text: 'OK', onPress: () => nav.navigate('Login') }
        ])
        return
      }
      Alert.alert('Akun sudah terdaftar', 'Email ini sudah terdaftar. Silakan masuk atau gunakan "Lupa password".', [
        { text: 'OK', onPress: () => nav.navigate('Login') }
      ])
    } catch (err: unknown) {
      Alert.alert('Gagal', getAuthErrorMessage(err, 'Gagal membuat akun'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.logoWrap}>
          <Image source={require('../../assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
          <Text style={styles.logoText}>Daftar Akun</Text>
          <Text style={styles.logoSub}>Buat akun dan mulai belanja elektronik terbaik</Text>
        </View>

        <View style={styles.form}>
          {[
            { label: 'Nama Lengkap', value: fullName, set: setFullName, placeholder: 'John Doe', type: 'default' },
            { label: 'Email', value: email, set: setEmail, placeholder: 'email@contoh.com', type: 'email-address' },
            { label: 'Password', value: password, set: setPassword, placeholder: 'Minimal 6 karakter', type: 'default', secure: true },
          ].map(field => (
            <View key={field.label} style={styles.inputWrap}>
              <Text style={styles.label}>{field.label}</Text>
              <TextInput
                style={styles.input}
                value={field.value}
                onChangeText={field.set}
                placeholder={field.placeholder}
                placeholderTextColor="#9ca3af"
                keyboardType={field.type as 'default' | 'email-address'}
                autoCapitalize={field.type === 'email-address' ? 'none' : 'words'}
                secureTextEntry={!!field.secure}
              />
            </View>
          ))}

          <TouchableOpacity style={styles.submitBtn} onPress={handleRegister} disabled={loading}>
            <Text style={styles.submitText}>{loading ? 'Memproses...' : 'Buat Akun'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginBtn} onPress={() => nav.navigate('Login')}>
            <Text style={styles.loginText}>Sudah punya akun? <Text style={styles.loginLink}>Masuk</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { flexGrow: 1, padding: 24 },
  logoWrap: { alignItems: 'center', paddingVertical: 30 },
  logoImage: { width: 84, height: 84, marginBottom: 12 },
  logoText: { fontSize: 24, fontWeight: '800', color: '#ee4d2d' },
  logoSub: { color: '#9ca3af', fontSize: 13, marginTop: 4, textAlign: 'center' },
  form: { backgroundColor: '#fff', borderRadius: 8, padding: 20, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
  inputWrap: { marginBottom: 16 },
  label: { color: '#374151', fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 6, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111' },
  submitBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  loginBtn: { alignItems: 'center', paddingVertical: 16 },
  loginText: { color: '#6b7280', fontSize: 13 },
  loginLink: { color: '#ee4d2d', fontWeight: '700' },
})
