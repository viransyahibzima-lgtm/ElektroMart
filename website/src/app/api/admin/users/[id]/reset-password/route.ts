import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

function getOrigin(req: NextRequest) {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL
  if (envUrl) return envUrl.replace(/\/$/, '')
  return req.nextUrl.origin
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = createAdminClient()

  let callerId: string | null = null
  const authHeader = req.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    const { data } = await admin.auth.getUser(authHeader.slice(7))
    callerId = data.user?.id ?? null
  } else {
    const supabase = createClient()
    const { data } = await supabase.auth.getUser()
    callerId = data.user?.id ?? null
  }

  if (!callerId) {
    return NextResponse.json({ error: 'Harus masuk sebagai admin' }, { status: 401 })
  }

  const { data: caller } = await admin
    .from('profiles')
    .select('role')
    .eq('id', callerId)
    .single()

  if (caller?.role !== 'admin') {
    return NextResponse.json({ error: 'Akses khusus admin' }, { status: 403 })
  }

  const { data: targetData, error: targetError } = await admin.auth.admin.getUserById(params.id)
  if (targetError || !targetData?.user?.email) {
    return NextResponse.json({ error: 'Email pengguna tidak ditemukan' }, { status: 404 })
  }

  const email = targetData.user.email
  const origin = getOrigin(req)
  const redirectTo = `${origin}/auth/callback?next=/auth/reset-password`

  // Generate recovery link as a reliable fallback (admin-only). This does not depend on SMTP delivery.
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: { redirectTo },
  })

  const actionLink = linkData?.properties?.action_link ?? null

  // Also try sending Supabase's standard recovery email (uses configured SMTP/Resend).
  const supabase = createClient()
  const { error: emailError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })

  if (emailError && !actionLink) {
    const msg = emailError.message.toLowerCase()
    if (msg.includes('rate') || msg.includes('limit') || msg.includes('too many')) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan email. Coba lagi sebentar lagi (cek juga limit Supabase/Resend).' },
        { status: 429 }
      )
    }
    return NextResponse.json({ error: emailError.message }, { status: 400 })
  }

  return NextResponse.json({
    ok: true,
    email,
    emailSent: !emailError,
    emailError: emailError?.message ?? null,
    actionLink,
    linkError: linkError?.message ?? null,
  })
}
