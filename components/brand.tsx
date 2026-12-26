import Link from 'next/link'
import { cn } from '@/lib/utils'

export function MothMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/25 bg-primary/10',
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" fill="none" className="size-6">
        <ellipse
          cx="10.2"
          cy="15.4"
          rx="6"
          ry="8.4"
          transform="rotate(-24 10.2 15.4)"
          fill="currentColor"
          className="text-primary"
          opacity="0.95"
        />
        <ellipse
          cx="21.8"
          cy="15.4"
          rx="6"
          ry="8.4"
          transform="rotate(24 21.8 15.4)"
          fill="currentColor"
          className="text-primary"
          opacity="0.55"
        />
        <path
          d="M16 9v14.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="text-foreground"
        />
        <circle cx="16" cy="8.2" r="1.5" fill="currentColor" className="text-foreground" />
      </svg>
    </span>
  )
}

export function Brand({
  href = '/',
  className,
  markClassName,
  wordmarkClassName,
}: {
  href?: string
  className?: string
  markClassName?: string
  wordmarkClassName?: string
}) {
  return (
    <Link
      href={href}
      aria-label="Moth — home"
      className={cn('inline-flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50', className)}
    >
      <MothMark className={markClassName} />
      <span
        className={cn(
          'font-serif text-3xl leading-none tracking-tight text-foreground',
          wordmarkClassName
        )}
      >
        moth<span className="text-primary">.</span>
      </span>
    </Link>
  )
}
