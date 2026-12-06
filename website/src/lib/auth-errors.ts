export function getAuthErrorMessage(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : ''
  const lower = message.toLowerCase()

  if (!message) return fallback

  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('email rate limit')) {
    return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi. (Batas email Supabase/Resend mungkin tercapai)'
  }
  if (lower.includes('invalid login credentials')) {
    return 'Email atau password salah'
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek inbox/spam kamu lalu klik link konfirmasi.'
  }
  if (lower.includes('user already registered') || lower.includes('already been registered') || lower.includes('already exists')) {
    return 'Email ini sudah terdaftar. Silakan masuk atau gunakan "Lupa password".'
  }
  if (lower.includes('password should be at least')) {
    return 'Password minimal 6 karakter'
  }
  if (lower.includes('unable to validate email address') || lower.includes('invalid email')) {
    return 'Format email tidak valid'
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Gagal terhubung ke server. Cek koneksi internet kamu.'
  }

  return message
}
