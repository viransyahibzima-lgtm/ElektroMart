import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'

interface AdminEmptyStateProps {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
}

export default function AdminEmptyState({ title, description, icon, action }: AdminEmptyStateProps) {
  return (
    <div className="text-center py-12">
      <div className="w-14 h-14 bg-surface rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
        {icon ?? <Inbox className="w-7 h-7" />}
      </div>
      <h3 className="text-gray-900 font-semibold mb-1">{title}</h3>
      {description && <p className="text-gray-500 text-sm mb-4">{description}</p>}
      {action}
    </div>
  )
}
