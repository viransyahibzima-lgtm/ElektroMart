import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

type AdminClient = ReturnType<typeof createAdminClient>

// Cek pemanggil: sesi cookie (web admin) atau Bearer token (aplikasi HP).
export async function requireAdmin(
  req: NextRequest
): Promise<{ admin: AdminClient; error?: never } | { admin?: never; error: NextResponse }> {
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
    return { error: NextResponse.json({ error: 'Harus masuk sebagai admin' }, { status: 401 }) }
  }

  const { data: caller } = await admin
    .from('profiles')
    .select('role')
    .eq('id', callerId)
    .single()

  if (caller?.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Akses khusus admin' }, { status: 403 }) }
  }

  return { admin }
}
