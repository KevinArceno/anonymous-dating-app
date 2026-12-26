import { Quote } from 'lucide-react'
import { AVATARS } from '@/lib/constants'
import { MaskAvatar } from '@/components/mask-avatar'

export function AuthAside() {
  return (
    <aside className="hidden max-w-lg flex-col gap-6 lg:flex">
      <div className="flex size-11 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
        <Quote className="size-5" aria-hidden="true" />
      </div>
      <p className="font-serif text-4xl leading-[1.08] tracking-tight text-foreground xl:text-5xl">
        “Saw you in the poetry circle. <em className="text-primary">I underlined the same line.</em>”
      </p>
      <p className="max-w-md text-base leading-relaxed text-muted-foreground">
        Moth conversations rarely start with a pickup line. They start with a shared corner of the
        city, and a spark you both chose to send.
      </p>
      <div className="flex items-center gap-3 pt-2">
        <div className="flex -space-x-2">
          {AVATARS.slice(0, 4).map((avatar) => (
            <MaskAvatar
              key={avatar.key}
              avatar={avatar.key}
              size="md"
              className="ring-2 ring-background"
            />
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Six masks already gathering in Chicago.
        </p>
      </div>
    </aside>
  )
}
