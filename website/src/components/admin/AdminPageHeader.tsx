import type { ReactNode } from 'react'

interface AdminPageHeaderProps {
  title: string
  description?: string
  action?: ReactNode
}

export default function AdminPageHeader({ title, description, action }: AdminPageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <span className="badge bg-brand/10 text-brand border border-brand/20">ADMIN</span>
        </div>
        {description && <p className="text-gray-500 mt-1 text-sm">{description}</p>}
      </div>
      {action}
    </div>
  )
}
