'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, ArrowLeft, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import toast from 'react-hot-toast'

const COOLDOWN_SECONDS = 60

function ForgotPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [sent, setSent] = useState(false)
  const [done, setDone] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setInterval(() => setCooldown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [cooldown])

  const normalizedEmail = () => email.trim().toLowerCase()

  const sendOtp = async () => {
    const normalized = normalizedEmail()
    if (!normalized) {
      toast.error('Masukkan email kamu')
      return false
    }
    if (cooldown > 0) return false

    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(normalized)
    setLoading(false)

    if (error) {
      const msg = error.message.toLowerCase()
      if (msg.includes('rate') || msg.includes('limit') || msg.includes('too many')) {
        toast.error('Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.')
        setCooldown(COOLDOWN_SECONDS)
      } else {
        toast.error(getAuthErrorMessage(error, 'Gagal mengirim kode OTP'))
      }
      return false
    }

    setSent(true)
    setCooldown(COOLDOWN_SECONDS)
    return true
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    await sendOtp()
  }

  const handleResend = async () => {
    if (loading || cooldown > 0) return
    const ok = await sendOtp()
    if (ok) toast.success('Kode OTP dikirim ulang')
  }

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    const normalized = normalizedEmail()
    const token = otp.trim()
    if (!normalized) return toast.error('Email wajib diisi')
    if (!token) return toast.error('Masukkan kode OTP dari email')
    if (password.length < 6) return toast.error('Password minimal 6 karakter')
    if (password !== confirm) return toast.error('Konfirmasi password tidak cocok')

    setVerifying(true)
    const supabase = createClient()
    const { data, error } = await supabase.auth.verifyOtp({
      email: normalized,
      token,
      type: 'recovery',
    })

    if (error) {
      setVerifying(false)
      const msg = error.message.toLowerCase()
      if (msg.includes('expired') || msg.includes('invalid') || msg.includes('token')) {
        toast.error('Kode OTP salah atau sudah kadaluarsa. Minta kode baru.')
      } else {
        toast.error(getAuthErrorMessage(error, 'Gagal memverifikasi kode OTP'))
      }
      return
    }

    if (!data.session) {
      // Some setups may still return a session; if not, try getting it.
      const { data: sessionData } = await supabase.auth.getSession()
      if (!sessionData.session) {
        setVerifying(false)
        toast.error('Sesi reset tidak terbentuk. Coba minta kode OTP baru.')
        return
      }
    }

    const { error: updateError } = await supabase.auth.updateUser({ password })
    setVerifying(false)

    if (updateError) {
      toast.error(getAuthErrorMessage(updateError, 'Gagal menyimpan password baru'))
      return
    }

    setDone(true)
    await supabase.auth.signOut()
    setTimeout(() => router.push(`/auth/login?email=${encodeURIComponent(normalized)}`), 2500)
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-b from-orange-50 via-white to-gray-50">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Password Berhasil Diubah!</h1>
          <p className="text-gray-500 mb-6">Password baru sudah disimpan. Silakan masuk dengan password baru.</p>
          <Link href={`/auth/login?email=${encodeURIComponent(normalizedEmail())}`} className="btn-primary inline-block">
            Masuk Sekarang
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-b from-orange-50 via-white to-gray-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center justify-center mb-4">
            <Image src="/logo.png" alt="Logo ElektroMart" width={96} height={96} className="w-24 h-24 object-contain" priority />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Lupa Password?</h1>
          <p className="text-gray-500 mt-2 text-sm">
            {sent
              ? 'Masukkan kode OTP yang dikirim ke email kamu, lalu buat password baru.'
              : 'Masukkan email kamu. Kami akan mengirim kode OTP untuk reset password.'}
          </p>
        </div>

        <div className="card p-8">
          <form onSubmit={sent ? handleReset : handleSend} className="space-y-5">
            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="input"
                placeholder="email@contoh.com"
                autoFocus
              />
            </div>

            {sent && (
              <>
                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Kode OTP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    className="input tracking-[0.3em] text-center text-lg font-semibold"
                    placeholder="Masukkan kode OTP"
                  />
                  <p className="text-xs text-gray-400 mt-2">
                    Cek inbox/spam email kamu. Kode OTP berlaku terbatas.
                  </p>
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Password Baru</label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      className="input pr-12"
                      placeholder="Minimal 6 karakter"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                    >
                      {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Konfirmasi Password Baru</label>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    className="input"
                    placeholder="Ketik ulang password baru"
                  />
                </div>
              </>
            )}

            {!sent ? (
              <button
                type="submit"
                disabled={loading || cooldown > 0}
                className="btn-primary w-full text-base py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Mengirim...' : cooldown > 0 ? `Tunggu ${cooldown}s` : 'Kirim Kode OTP'}
              </button>
            ) : (
              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={verifying}
                  className="btn-primary w-full text-base py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {verifying ? 'Memverifikasi...' : 'Verifikasi OTP & Simpan Password'}
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={loading || cooldown > 0}
                  className="btn-outline w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Mengirim...' : cooldown > 0 ? `Kirim ulang OTP (${cooldown}s)` : 'Kirim ulang kode OTP'}
                </button>
              </div>
            )}
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali ke halaman masuk
            </Link>
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-4 text-center">
          Catatan: email OTP/reset dikirim lewat Supabase. Pastikan template email Supabase menampilkan kode OTP (<code>{'{{ .Token }}'}</code>).
        </p>
      </div>
    </div>
  )
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordForm />
    </Suspense>
  )
}
