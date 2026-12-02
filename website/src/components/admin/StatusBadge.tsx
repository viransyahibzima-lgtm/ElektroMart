import { getOrderStatusMeta } from '@/lib/order-status'

export default function StatusBadge({ status }: { status: string }) {
  const meta = getOrderStatusMeta(status)
  return <span className={`badge ${meta.badge}`}>{meta.label}</span>
}
