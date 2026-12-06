'use client'

import { useState } from 'react'
import { KeyRound, Copy, X } from 'lucide-react'
import toast from 'react-hot-toast'

type ResetResponse = {
  ok?: boolean
  email?: string
  emailSent?: boolean
  emailError?: string | null
  actionLink?: string | null
  error?: string
}

export default function ResetUserPasswordButton({ id, name }: { id: string; name: string }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ResetResponse | null>(null)

  const handleReset = async () => {
    if (!window.confirm(`Kirim link reset password ke akun "${name}"?`)) return
    setBusy(true)
    setResult(null)
    try {
      const res = await fetch(`/api/admin/users/${id}/reset-password`, { method: 'POST' })
      const body = (await res.json().catch(() => ({}))) as ResetResponse
      if (!res.ok) {
        toast.error(body.error ?? 'Gagal mengirim link reset password')
        return
      }
      setResult(body)
      if (body.emailSent) {
        toast.success(`Email reset password dikirim${body.email ? ` ke ${body.email}` : ''}`)
      } else {
        toast('Email mungkin tidak terkirim. Gunakan link manual di bawah.', { icon: '⚠️' })
      }
    } catch {
      toast.error('Tidak dapat terhubung ke server')
    } finally {
      setBusy(false)
    }
  }

  const copyLink = async () => {
    if (!result?.actionLink) return
    try {
      await navigator.clipboard.writeText(result.actionLink)
      toast.success('Link reset password disalin')
    } catch {
      toast.error('Gagal menyalin link')
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={handleReset}
        disabled={busy}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50 border border-blue-200 hover:border-blue-300 bg-blue-50 rounded-md px-2.5 py-1.5 transition-colors"
        title="Kirim link reset password"
      >
        <KeyRound className="w-3.5 h-3.5" />
        {busy ? 'Mengirim...' : 'Reset PW'}
      </button>

      {result?.actionLink && (
        <div className="w-[320px] max-w-[70vw] rounded-md border border-amber-200 bg-amber-50 p-2 text-left">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] text-amber-800">
              {result.emailSent
                ? `Email dikirim${result.email ? ` ke ${result.email}` : ''}. Jika tidak masuk, salin link ini:`
                : `Email tidak terkirim${result.emailError ? ` (${result.emailError})` : ''}. Kirim link ini manual ke user:`}
            </p>
            <button type="button" onClick={() => setResult(null)} className="text-amber-700 hover:text-amber-900" aria-label="Tutup">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-2 flex gap-2">
            <input
              readOnly
              value={result.actionLink}
              className="min-w-0 flex-1 rounded border border-amber-200 bg-white px-2 py-1 text-[10px] text-gray-700"
            />
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1 rounded border border-amber-300 bg-white px-2 py-1 text-[10px] font-semibold text-amber-800 hover:bg-amber-100"
            >
              <Copy className="w-3 h-3" /> Salin
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
