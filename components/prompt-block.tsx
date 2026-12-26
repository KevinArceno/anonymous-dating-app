import { getPrompt } from '@/lib/constants'
import { cn } from '@/lib/utils'

export function PromptBlock({
  promptKey,
  answer,
  className,
  compact = false,
}: {
  promptKey?: string | null
  answer?: string | null
  className?: string
  compact?: boolean
}) {
  if (!answer) return null
  const prompt = getPrompt(promptKey)
  return (
    <div className={cn('space-y-1.5', className)}>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/90">
        {prompt.label}
      </p>
      <p
        className={cn(
          'font-serif leading-snug text-foreground',
          compact ? 'text-lg' : 'text-2xl'
        )}
      >
        {answer}
      </p>
    </div>
  )
}
