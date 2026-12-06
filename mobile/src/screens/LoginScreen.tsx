import React, { useEffect, useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert, Image } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import type { StackNavigationProp } from '@react-navigation/stack'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import type { RootStackParamList } from '@/navigation/AppNavigator'

type Nav = StackNavigationProp<RootStackParamList>

export default function LoginScreen() {
  const nav = useNavigation<Nav>()
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPass, setShowNewPass] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setInterval(() => setCooldown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [cooldown])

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
    } catch (err) {
      Alert.alert('Gagal Masuk', getAuthErrorMessage(err, 'Email atau password salah'))
    } finally {
      setLoading(false)
    }
  }

  const handleSendOtp = async () => {
    const normalized = email.trim().toLowerCase()
    if (!normalized) return Alert.alert('Perhatian', 'Masukkan email kamu terlebih dahulu')
    if (cooldown > 0) return
    setForgotLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(normalized)
    setForgotLoading(false)
    if (error) {
      const msg = error.message.toLowerCase()
      if (msg.includes('rate') || msg.includes('limit') || msg.includes('too many')) {
        setCooldown(60)
      }
      Alert.alert('Gagal', getAuthErrorMessage(error, 'Gagal mengirim kode OTP'))
      return
    }
    setForgotSent(true)
    setCooldown(60)
    Alert.alert('OTP Terkirim', 'Cek email kamu untuk kode OTP, lalu masukkan kode dan password baru.')
  }

  const handleVerifyOtpAndReset = async () => {
    const normalized = email.trim().toLowerCase()
    const token = otp.trim()
    if (!normalized) return Alert.alert('Perhatian', 'Email wajib diisi')
    if (!token) return Alert.alert('Perhatian', 'Masukkan kode OTP dari email')
    if (newPassword.length < 6) return Alert.alert('Perhatian', 'Password baru minimal 6 karakter')
    if (newPassword !== confirmPassword) return Alert.alert('Perhatian', 'Konfirmasi password tidak cocok')

    setResetting(true)
    const { data, error } = await supabase.auth.verifyOtp({
      email: normalized,
      token,
      type: 'recovery',
    })

    if (error) {
      setResetting(false)
      const msg = error.message.toLowerCase()
      if (msg.includes('expired') || msg.includes('invalid') || msg.includes('token')) {
        Alert.alert('OTP Tidak Valid', 'Kode OTP salah atau sudah kadaluarsa. Minta kode baru.')
      } else {
        Alert.alert('Gagal', getAuthErrorMessage(error, 'Gagal memverifikasi kode OTP'))
      }
      return
    }

    if (!data.session) {
      const { data: sessionData } = await supabase.auth.getSession()
      if (!sessionData.session) {
        setResetting(false)
        Alert.alert('Gagal', 'Sesi reset tidak terbentuk. Coba minta kode OTP baru.')
        return
      }
    }

    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
    setResetting(false)
    if (updateError) {
      Alert.alert('Gagal', getAuthErrorMessage(updateError, 'Gagal menyimpan password baru'))
      return
    }

    await supabase.auth.signOut()
    setPassword('')
    setOtp('')
    setNewPassword('')
    setConfirmPassword('')
    setForgotMode(false)
    setForgotSent(false)
    Alert.alert('Berhasil', 'Password berhasil diubah. Silakan masuk dengan password baru.')
  }

  // Tampilan lupa password (OTP)
  if (forgotMode) {
    return (
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.logoWrap}>
            <Image source={require('../../assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
            <Text style={styles.logoText}>Lupa Password?</Text>
            <Text style={styles.logoSub}>
              {forgotSent
                ? `Kode OTP dikirim ke ${email.trim().toLowerCase()}. Masukkan OTP dan password baru.`
                : 'Masukkan email akunmu, lalu kami kirim kode OTP untuk reset password.'}
            </Text>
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

            {forgotSent && (
              <>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Kode OTP</Text>
                  <TextInput
                    style={[styles.input, { textAlign: 'center', letterSpacing: 4, fontWeight: '700' }]}
                    value={otp}
                    onChangeText={setOtp}
                    placeholder="Masukkan kode OTP"
                    placeholderTextColor="#9ca3af"
                    keyboardType="number-pad"
                    autoCapitalize="none"
                  />
                </View>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Password Baru</Text>
                  <View style={styles.passWrap}>
                    <TextInput
                      style={[styles.input, { paddingRight: 44 }]}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder="Minimal 6 karakter"
                      placeholderTextColor="#9ca3af"
                      secureTextEntry={!showNewPass}
                    />
                    <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowNewPass(!showNewPass)}>
                      <Ionicons name={showNewPass ? 'eye-off' : 'eye'} size={20} color="#9ca3af" />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Konfirmasi Password Baru</Text>
                  <TextInput
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Ketik ulang password baru"
                    placeholderTextColor="#9ca3af"
                    secureTextEntry={!showNewPass}
                  />
                </View>
              </>
            )}

            {!forgotSent ? (
              <TouchableOpacity
                style={[styles.submitBtn, (forgotLoading || cooldown > 0) && { opacity: 0.6 }]}
                onPress={handleSendOtp}
                disabled={forgotLoading || cooldown > 0}
              >
                <Text style={styles.submitText}>
                  {forgotLoading ? 'Mengirim...' : cooldown > 0 ? `Tunggu ${cooldown}s` : 'Kirim Kode OTP'}
                </Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity style={[styles.submitBtn, resetting && { opacity: 0.6 }]} onPress={handleVerifyOtpAndReset} disabled={resetting}>
                  <Text style={styles.submitText}>{resetting ? 'Memverifikasi...' : 'Verifikasi OTP & Simpan Password'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.resendBtn, (forgotLoading || cooldown > 0) && { opacity: 0.6 }]}
                  onPress={handleSendOtp}
                  disabled={forgotLoading || cooldown > 0}
                >
                  <Text style={styles.resendBtnText}>
                    {forgotLoading ? 'Mengirim...' : cooldown > 0 ? `Kirim ulang OTP (${cooldown}s)` : 'Kirim ulang kode OTP'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          <TouchableOpacity style={styles.backBtn} onPress={() => { setForgotMode(false); setForgotSent(false); setOtp(''); setNewPassword(''); setConfirmPassword('') }}>
            <Ionicons name="arrow-back" size={16} color="#ee4d2d" />
            <Text style={styles.backBtnText}>Kembali ke Masuk</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    )
  }

  // Tampilan login biasa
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
            <View style={styles.labelRow}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity onPress={() => setForgotMode(true)}>
                <Text style={styles.forgotLink}>Lupa password?</Text>
              </TouchableOpacity>
            </View>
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
  logoSub: { color: '#9ca3af', fontSize: 13, marginTop: 4, textAlign: 'center', paddingHorizontal: 8 },
  form: { backgroundColor: '#fff', borderRadius: 8, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  inputWrap: { marginBottom: 16 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  label: { color: '#374151', fontSize: 13, fontWeight: '600', marginBottom: 6 },
  forgotLink: { color: '#ee4d2d', fontSize: 12, fontWeight: '600' },
  input: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 6, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111' },
  passWrap: { position: 'relative' },
  eyeBtn: { position: 'absolute', right: 12, top: 12 },
  submitBtn: { backgroundColor: '#ee4d2d', borderRadius: 6, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  regBtn: { alignItems: 'center', paddingVertical: 4, marginTop: 12 },
  regText: { color: '#6b7280', fontSize: 13 },
  regLink: { color: '#ee4d2d', fontWeight: '700' },
  resendBtn: { borderWidth: 1, borderColor: '#ee4d2d', borderRadius: 6, paddingVertical: 12, alignItems: 'center', marginTop: 10 },
  resendBtnText: { color: '#ee4d2d', fontWeight: '700', fontSize: 13 },
  backBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24 },
  backBtnText: { color: '#ee4d2d', fontWeight: '600', fontSize: 13 },
})
