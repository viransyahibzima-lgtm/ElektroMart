'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ArrowLeft, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const COOLDOWN_SECONDS = 60

function ForgotPasswordForm() {
  const searchParams = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setInterval(() => setCooldown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [cooldown])

  const sendReset = async () => {
    const normalized = email.trim().toLowerCase()
    if (!normalized) {
      toast.error('Masukkan email kamu')
      return false
    }
    if (cooldown > 0) return false

    setLoading(true)
    const supabase = createClient()
    const redirectTo = `${window.location.origin}/auth/callback?next=/auth/reset-password`
    const { error } = await supabase.auth.resetPasswordForEmail(normalized, { redirectTo })
    setLoading(false)

    if (error) {
      const msg = error.message.toLowerCase()
      if (msg.includes('rate') || msg.includes('limit') || msg.includes('too many')) {
        toast.error('Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.')
        setCooldown(COOLDOWN_SECONDS)
      } else {
        toast.error(error.message || 'Gagal mengirim link reset password')
      }
      return false
    }

    setSent(true)
    setCooldown(COOLDOWN_SECONDS)
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await sendReset()
  }

  const handleResend = async () => {
    if (loading || cooldown > 0) return
    const ok = await sendReset()
    if (ok) toast.success('Link reset password dikirim ulang')
  }

  if (sent) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-b from-orange-50 via-white to-gray-50">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Email Terkirim!</h1>
          <p className="text-gray-500 mb-2">Link reset password telah dikirim ke:</p>
          <p className="text-brand font-semibold mb-6 break-all">{email.trim().toLowerCase()}</p>
          <p className="text-gray-400 text-sm mb-6">
            Cek inbox atau folder spam kamu. Link berlaku selama 1 jam.
          </p>
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleResend}
              disabled={loading || cooldown > 0}
              className="btn-outline w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Mengirim...' : cooldown > 0 ? `Kirim ulang (${cooldown}s)` : 'Kirim ulang link'}
            </button>
            <Link href="/auth/login" className="btn-primary inline-block w-full py-3 text-center">
              Kembali ke Halaman Masuk
            </Link>
          </div>
          <p className="text-xs text-gray-400 mt-4">
            Tidak menerima email? Pastikan email sudah benar dan coba kirim ulang setelah hitungan selesai.
          </p>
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
            Masukkan email kamu dan kami akan mengirimkan link untuk reset password.
          </p>
        </div>

        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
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
            <button
              type="submit"
              disabled={loading || cooldown > 0}
              className="btn-primary w-full text-base py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Mengirim...' : cooldown > 0 ? `Tunggu ${cooldown}s` : 'Kirim Link Reset Password'}
            </button>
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
