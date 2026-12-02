import type { OrderStatus } from '@/types/database'

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
]

interface OrderStatusMeta {
  label: string
  badge: string
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: { label: 'Menunggu', badge: 'bg-yellow-100 text-yellow-700' },
  paid: { label: 'Dibayar', badge: 'bg-blue-100 text-blue-700' },
  processing: { label: 'Diproses', badge: 'bg-brand/10 text-brand' },
  shipped: { label: 'Dikirim', badge: 'bg-cyan-100 text-cyan-700' },
  delivered: { label: 'Diterima', badge: 'bg-green-100 text-green-700' },
  cancelled: { label: 'Dibatalkan', badge: 'bg-red-100 text-red-700' },
}

export function getOrderStatusMeta(status: string): OrderStatusMeta {
  return ORDER_STATUS_META[status as OrderStatus] ?? { label: status, badge: 'bg-gray-100 text-gray-600' }
}
