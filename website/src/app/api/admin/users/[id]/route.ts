import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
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

  if (params.id === callerId) {
    return NextResponse.json({ error: 'Tidak bisa menghapus akun sendiri' }, { status: 400 })
  }

  const { count } = await admin
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', params.id)

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: 'Pengguna ini masih memiliki pesanan dan tidak bisa dihapus.' },
      { status: 409 }
    )
  }

  const { error } = await admin.auth.admin.deleteUser(params.id)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}
