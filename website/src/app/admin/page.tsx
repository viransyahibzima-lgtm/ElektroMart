import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Package, ShoppingCart, Users, TrendingUp, Plus } from 'lucide-react'
import AdminPageHeader from '@/components/admin/AdminPageHeader'

export default async function AdminPage() {
  const supabase = createClient()

  const [
    { count: productCount },
    { count: orderCount },
    { count: userCount },
    { count: pendingCount },
    { data: recentOrders },
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const stats = [
    { label: 'Total Produk', value: productCount ?? 0, icon: Package, color: 'text-brand', bg: 'bg-brand/10' },
    { label: 'Total Pesanan', value: orderCount ?? 0, icon: ShoppingCart, color: 'text-green-600', bg: 'bg-green-500/10' },
    { label: 'Total Pengguna', value: userCount ?? 0, icon: Users, color: 'text-yellow-600', bg: 'bg-yellow-500/10' },
    { label: 'Pesanan Baru', value: pendingCount ?? 0, icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-500/10' },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      <AdminPageHeader
        title="Admin Dashboard"
        description="Kelola toko ElektroMart"
        action={
          <Link href="/admin/products/new" className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Tambah Produk
          </Link>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map(s => (
          <div key={s.label} className="card p-5">
            <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center mb-3`}>
              <s.icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-gray-500 text-sm mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {[
          { href: '/admin/products', label: 'Kelola Produk', desc: 'Tambah, edit, hapus produk', icon: Package },
          { href: '/admin/orders', label: 'Kelola Pesanan', desc: 'Lihat dan update status pesanan', icon: ShoppingCart },
          { href: '/admin/users', label: 'Kelola Pengguna', desc: 'Lihat daftar pengguna', icon: Users },
        ].map(link => (
          <Link key={link.href} href={link.href} className="card p-5 hover:border-brand/50 transition-colors group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-brand/10 rounded-xl flex items-center justify-center group-hover:bg-brand/20 transition-colors">
                <link.icon className="w-6 h-6 text-brand" />
              </div>
              <div>
                <h3 className="text-gray-900 font-semibold">{link.label}</h3>
                <p className="text-gray-500 text-sm">{link.desc}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-border flex items-center justify-between">
          <h2 className="text-gray-900 font-bold">Pesanan Terbaru</h2>
          <Link href="/admin/orders" className="text-brand text-sm hover:text-brand-light">Lihat Semua</Link>
        </div>
        {recentOrders && recentOrders.length > 0 ? (
          <div className="divide-y divide-surface-border">
            {recentOrders.map(order => (
              <div key={order.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-gray-900 text-sm font-medium">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-gray-500 text-xs">{order.shipping_name} • {order.shipping_city}</p>
                </div>
                <div className="text-right">
                  <span className={`badge text-xs ${
                    order.status === 'pending' ? 'bg-yellow-500/15 text-yellow-700' :
                    order.status === 'delivered' ? 'bg-green-500/15 text-green-700' :
                    'bg-brand/10 text-brand'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="p-8 text-center text-gray-500">Belum ada pesanan</p>
        )}
      </div>
    </div>
  )
}
