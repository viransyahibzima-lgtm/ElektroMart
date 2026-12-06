export function getAuthErrorMessage(err: unknown, fallback: string): string {
  const anyErr = err as { message?: string; code?: string; status?: number; name?: string }
  const message = err instanceof Error ? err.message : (anyErr?.message || '')
  const code = String(anyErr?.code || '').toLowerCase()
  const lower = `${message} ${code}`.toLowerCase()

  if (!message && !code) return fallback

  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('email rate limit') || lower.includes('over_email_send_rate_limit')) {
    return 'Terlalu banyak permintaan email. Tunggu 1-2 menit lalu coba lagi. Jika terus terjadi, batas kirim email Supabase/Resend sedang tercapai.'
  }
  if (lower.includes('error sending confirmation email') || lower.includes('error sending recovery email') || lower.includes('confirmation email')) {
    return 'Gagal mengirim email konfirmasi. Coba lagi sebentar, atau cek konfigurasi SMTP/Resend di Supabase.'
  }
  if (lower.includes('invalid login credentials')) {
    return 'Email atau password salah'
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek inbox/spam kamu lalu klik link konfirmasi.'
  }
  if (lower.includes('user already registered') || lower.includes('already been registered') || lower.includes('already exists') || lower.includes('user_already_exists')) {
    return 'Email ini sudah terdaftar. Silakan masuk atau gunakan "Lupa password".'
  }
  if (lower.includes('password should be at least') || lower.includes('weak_password')) {
    return 'Password minimal 6 karakter'
  }
  if (lower.includes('unable to validate email address') || lower.includes('invalid email') || lower.includes('validation_failed')) {
    return 'Format email tidak valid. Gunakan email aktif yang benar.'
  }
  if (lower.includes('signup is disabled') || lower.includes('signups not allowed')) {
    return 'Pendaftaran sedang dinonaktifkan di Supabase. Aktifkan Signups di pengaturan Auth Supabase.'
  }
  if (lower.includes('database error saving new user')) {
    return 'Akun gagal dibuat karena error database Supabase (mis. trigger/profile). Coba lagi, lalu cek log Auth/SQL Supabase.'
  }
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('failed to fetch')) {
    return 'Gagal terhubung ke server. Cek koneksi internet kamu.'
  }

  return message || fallback
}
