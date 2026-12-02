import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface AdminCardProps {
  title?: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}

export default function AdminCard({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: AdminCardProps) {
  const hasHeader = Boolean(title || action)
  return (
    <section className={cn('card', className)}>
      {hasHeader && (
        <div className="px-5 py-4 border-b border-surface-border flex items-center justify-between gap-3">
          <div>
            {title && <h2 className="text-gray-900 font-bold">{title}</h2>}
            {subtitle && <p className="text-gray-500 text-xs mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  )
}
