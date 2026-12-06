'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

function ResetPasswordForm() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [ready, setReady] = useState(false)
  const [invalidLink, setInvalidLink] = useState(false)

  useEffect(() => {
    // Supabase menaruh token di hash URL setelah redirect dari email
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setReady(true)
      }
    })
    // Jika sudah ada sesi aktif (hash sudah diproses / callback sudah menukar code), langsung ready
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true)
    })

    // Jika setelah beberapa detik belum ada sesi, tampilkan pesan link tidak valid/kadaluarsa
    const timeout = setTimeout(() => {
      setReady((current) => {
        if (!current) setInvalidLink(true)
        return current
      })
    }, 4000)

    return () => {
      subscription.unsubscribe()
      clearTimeout(timeout)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 6) return toast.error('Password minimal 6 karakter')
    if (password !== confirm) return toast.error('Konfirmasi password tidak cocok')
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (error) {
      toast.error(error.message)
      return
    }
    setDone(true)
    setTimeout(() => router.push('/auth/login'), 3000)
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-b from-orange-50 via-white to-gray-50">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Password Berhasil Diubah!</h1>
          <p className="text-gray-500 mb-6">Kamu akan diarahkan ke halaman masuk dalam 3 detik...</p>
          <Link href="/auth/login" className="btn-primary inline-block">Masuk Sekarang</Link>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-b from-orange-50 via-white to-gray-50">
        <div className="w-full max-w-md text-center">
          {invalidLink ? (
            <>
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-red-500 text-2xl font-bold">!</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 mb-2">Link reset tidak valid</h1>
              <p className="text-gray-500 text-sm mb-6">
                Link reset password sudah kadaluarsa, sudah dipakai, atau tidak lengkap.
              </p>
              <Link href="/auth/forgot-password" className="btn-primary inline-block">
                Minta Link Baru
              </Link>
            </>
          ) : (
            <>
              <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-500 text-sm">Memverifikasi link reset password...</p>
              <p className="text-gray-400 text-xs mt-4">
                Jika halaman ini tidak berubah,{' '}
                <Link href="/auth/forgot-password" className="text-brand hover:underline">
                  minta link baru
                </Link>
                .
              </p>
            </>
          )}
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
          <h1 className="text-2xl font-bold text-gray-900">Buat Password Baru</h1>
          <p className="text-gray-500 mt-2 text-sm">Masukkan password baru untuk akunmu.</p>
        </div>

        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Password Baru</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="input pr-12"
                  placeholder="Minimal 6 karakter"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Konfirmasi Password</label>
              <input
                type={showPass ? 'text' : 'password'}
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                required
                className="input"
                placeholder="Ketik ulang password baru"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-base py-3"
            >
              {loading ? 'Menyimpan...' : 'Simpan Password Baru'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  )
}
