import { getIntent } from '@/lib/constants'
import { cn } from '@/lib/utils'

export function IntentChips({
  intents,
  className,
  tone = 'default',
}: {
  intents: string[]
  className?: string
  tone?: 'default' | 'muted'
}) {
  const valid = intents.map((intent) => getIntent(intent)).filter(Boolean)
  if (valid.length === 0) return null
  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {valid.map((intent) => (
        <li
          key={intent!.key}
          className={cn(
            'rounded-full border px-2.5 py-1 text-xs font-medium tracking-wide',
            tone === 'muted'
              ? 'border-border bg-background/40 text-muted-foreground'
              : 'border-primary/25 bg-primary/10 text-primary'
          )}
        >
          {intent!.short}
        </li>
      ))}
    </ul>
  )
}
