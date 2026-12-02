import { createClient } from '@/lib/supabase/server'
import { ShoppingCart } from 'lucide-react'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminCard from '@/components/admin/AdminCard'
import AdminEmptyState from '@/components/admin/AdminEmptyState'
import StatusBadge from '@/components/admin/StatusBadge'
import OrderStatusUpdater from '@/components/admin/OrderStatusUpdater'
import OrderEtaUpdater from '@/components/admin/OrderEtaUpdater'
import DeleteOrderButton from '@/components/admin/DeleteOrderButton'
import AutoRefresh from '@/components/admin/AutoRefresh'
import { formatRupiah } from '@/lib/utils'
import type { Order } from '@/types/database'

export default async function AdminOrdersPage() {
  const supabase = createClient()

  const [{ data: orders }, { data: profiles }] = await Promise.all([
    supabase
      .from('orders')
      .select('*, order_items(id)')
      .order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, full_name'),
  ])

  const orderList = (orders ?? []) as (Order & { order_items?: { id: string }[] })[]
  const names = new Map((profiles ?? []).map(p => [p.id, p.full_name]))

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      <AutoRefresh />
      <AdminPageHeader
        title="Kelola Pesanan"
        description={`${orderList.length} pesanan tercatat`}
      />

      <AdminCard bodyClassName="p-0">
        {orderList.length === 0 ? (
          <AdminEmptyState
            title="Belum ada pesanan"
            description="Pesanan pelanggan akan muncul di sini."
            icon={<ShoppingCart className="w-7 h-7" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-border">
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Pesanan</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium hidden sm:table-cell">Pelanggan</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium hidden lg:table-cell">Tujuan</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium hidden md:table-cell">Item</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Total</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Status</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium hidden md:table-cell">Estimasi</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Ubah</th>
                  <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {orderList.map(order => (
                  <tr key={order.id} className="hover:bg-surface-hover transition-colors">
                    <td className="px-5 py-3">
                      <p className="text-gray-900 text-sm font-medium">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-gray-500 text-xs mt-0.5">
                        {new Date(order.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric', month: 'short', year: 'numeric',
                        })}
                      </p>
                    </td>
                    <td className="px-5 py-3 hidden sm:table-cell">
                      <p className="text-gray-700 text-sm">{names.get(order.user_id) ?? '-'}</p>
                      <p className="text-gray-500 text-xs">{order.shipping_phone}</p>
                    </td>
                    <td className="px-5 py-3 hidden lg:table-cell">
                      <p className="text-gray-700 text-sm">{order.shipping_city}</p>
                      <p className="text-gray-500 text-xs truncate max-w-[200px]">{order.shipping_address}</p>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <span className="text-gray-700 text-sm">{order.order_items?.length ?? 0} produk</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-gray-900 text-sm font-medium">
                        {formatRupiah(order.total_amount)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <OrderEtaUpdater orderId={order.id} userId={order.user_id} current={order.estimated_delivery ?? null} />
                    </td>
                    <td className="px-5 py-3">
                      <OrderStatusUpdater orderId={order.id} userId={order.user_id} status={order.status} />
                    </td>
                    <td className="px-5 py-3">
                      <DeleteOrderButton id={order.id} label={`#${order.id.slice(0, 8).toUpperCase()}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  )
}
