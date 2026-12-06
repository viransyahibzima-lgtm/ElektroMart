import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

type Body = { email?: string; password?: string; fullName?: string }

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Body
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  const fullName = String(body.fullName ?? '').trim()

  if (!fullName) return NextResponse.json({ error: 'Nama lengkap wajib diisi' }, { status: 400 })
  if (!email) return NextResponse.json({ error: 'Email wajib diisi' }, { status: 400 })
  if (password.length < 6) return NextResponse.json({ error: 'Password minimal 6 karakter' }, { status: 400 })

  // Coba flow normal dulu (menghormati setting Supabase). Ini akan mengirim email konfirmasi bila SMTP/setting aktif.
  const supabase = createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${req.nextUrl.origin}/auth/callback?next=/account`,
    },
  })

  if (!error) {
    const identities = (data.user as { identities?: unknown[] } | null)?.identities
    if (data.user && Array.isArray(identities) && identities.length === 0) {
      return NextResponse.json({ status: 'existing' as const })
    }
    if (data.session) return NextResponse.json({ status: 'session-created' as const })
    return NextResponse.json({ status: 'confirmation-email' as const })
  }

  const msg = (error.message || '').toLowerCase()
  const code = String((error as { code?: string }).code || '').toLowerCase()
  const shouldFallback =
    msg.includes('error sending confirmation email') ||
    msg.includes('error sending recovery email') ||
    msg.includes('confirmation email') ||
    msg.includes('email rate limit') ||
    msg.includes('over_email_send_rate_limit') ||
    code === 'unexpected_failure'

  if (!shouldFallback) {
    return NextResponse.json({ error: error.message, code: (error as { code?: string }).code ?? null }, { status: error.status ?? 400 })
  }

  // Fallback: buat user langsung via service role (auto-confirm) agar pendaftaran tetap bisa dipakai
  // saat pengiriman email Supabase/Resend bermasalah. User tetap harus login manual (tidak ada session client).
  try {
    const admin = createAdminClient()
    const { data: created, error: adminError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    })

    if (adminError) {
      const adminMsg = (adminError.message || '').toLowerCase()
      if (adminMsg.includes('already') || adminMsg.includes('exists') || adminMsg.includes('registered')) {
        return NextResponse.json({ status: 'existing' as const, fallback: true })
      }
      return NextResponse.json({ error: adminError.message, code: (adminError as { code?: string }).code ?? null, fallback: true }, { status: 400 })
    }

    // Pastikan profile ada (trigger biasanya membuatnya, ini cadangan).
    if (created.user) {
      await admin.from('profiles').upsert({ id: created.user.id, email, full_name: fullName }, { onConflict: 'id' })
    }

    return NextResponse.json({ status: 'account-created' as const, fallback: true })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Gagal membuat akun'
    return NextResponse.json({ error: message, fallback: true }, { status: 500 })
  }
}
