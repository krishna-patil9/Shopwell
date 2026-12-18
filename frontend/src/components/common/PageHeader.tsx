import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  eyebrow?: ReactNode
  title: string
  description?: ReactNode
  actions?: ReactNode
  className?: string
}

/** Spacious editorial page header inspired by Apple and Linear product surfaces. */
export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'mb-8 flex flex-col gap-4 pb-2 md:flex-row md:items-end md:justify-between',
        className,
      )}
    >
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <div className="mb-2.5">{eyebrow}</div>}
        <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl sm:leading-[1.12]">
          {title}
        </h1>
        {description && (
          <div className="mt-2.5 text-[15px] leading-relaxed text-neutral-500">{description}</div>
        )}
      </div>

      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
