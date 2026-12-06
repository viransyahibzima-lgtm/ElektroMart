'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { getAuthErrorMessage } from '@/lib/auth-errors'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const router = useRouter()
  const { signUp, isLoading } = useAuthStore()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const normalizedEmail = email.trim().toLowerCase()
    const normalizedName = fullName.trim()
    if (!normalizedName) return toast.error('Nama lengkap wajib diisi')
    if (!normalizedEmail) return toast.error('Email wajib diisi')
    if (password.length < 6) return toast.error('Password minimal 6 karakter')
    try {
      const result = await signUp(normalizedEmail, password, normalizedName)
      if (result === 'confirmation-email') {
        toast.success('Akun berhasil dibuat! Cek email kamu untuk konfirmasi.')
        router.push(`/auth/login${normalizedEmail ? `?email=${encodeURIComponent(normalizedEmail)}` : ''}`)
        return
      }
      if (result === 'existing') {
        toast('Email ini sudah terdaftar. Silakan masuk.', { icon: 'ℹ️' })
        router.push(`/auth/login${normalizedEmail ? `?email=${encodeURIComponent(normalizedEmail)}` : ''}`)
        return
      }
      if (result === 'account-created') {
        toast.success('Akun berhasil dibuat. Silakan masuk dengan email dan password kamu.')
        router.push(`/auth/login${normalizedEmail ? `?email=${encodeURIComponent(normalizedEmail)}` : ''}`)
        return
      }

      toast.success('Akun berhasil dibuat! Kamu sudah masuk.')
      router.replace('/account')
      router.refresh()
    } catch (err: unknown) {
      toast.error(getAuthErrorMessage(err, 'Gagal membuat akun'))
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-b from-orange-50 via-white to-gray-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center justify-center mb-4">
            <Image src="/logo.png" alt="Logo ElektroMart" width={96} height={96} className="w-24 h-24 object-contain" priority />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Buat Akun Baru</h1>
          <p className="text-gray-600 mt-2">Daftar dan mulai berbelanja elektronik terbaik</p>
        </div>

        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Nama Lengkap</label>
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                required
                className="input"
                placeholder="Nama lengkap"
                autoComplete="name"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="input"
                placeholder="email@contoh.com"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="input pr-12"
                  placeholder="Minimal 6 karakter"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-900"
                >
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isLoading} className="btn-primary w-full text-base py-3">
              {isLoading ? 'Memproses...' : 'Buat Akun'}
            </button>
          </form>

          <p className="text-center text-gray-600 text-sm mt-6">
            Sudah punya akun?{' '}
            <Link href="/auth/login" className="text-brand hover:text-brand-light font-medium">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
