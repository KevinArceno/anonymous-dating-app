import Image from 'next/image'
import { ArrowUpRight, CalendarDays, Check, Loader2, MapPin, UsersRound } from 'lucide-react'
import { getAccent } from '@/lib/constants'
import type { CircleSummary } from '@/lib/types'
import { cn } from '@/lib/utils'
import { AvatarStack, MaskAvatar } from '@/components/mask-avatar'
import { Button } from '@/components/ui/button'

export function CircleCard({
  circle,
  onOpen,
  onToggleJoin,
  isWorking,
  eager = false,
}: {
  circle: CircleSummary
  onOpen: () => void
  onToggleJoin: (circle: CircleSummary) => void
  isWorking: boolean
  eager?: boolean
}) {
  const accent = getAccent(circle.accent)
  const otherMembers = circle.members.filter((member) => member.userId !== circle.host?.userId)

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-lg shadow-black/10">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${circle.name} details`}
        className="relative block aspect-[16/10] w-full overflow-hidden text-left outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/60"
      >
        <Image
          src={circle.cover}
          alt=""
          fill
          loading={eager ? 'eager' : 'lazy'}
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 420px"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.035]"
        />
        <span className="absolute inset-0 bg-gradient-to-t from-background/85 via-background/10 to-transparent" />
        <span
          className={cn(
            'absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur',
            accent.border,
            accent.bg,
            accent.text
          )}
        >
          <span className={cn('size-1.5 rounded-full', accent.dot)} aria-hidden="true" />
          {circle.interest}
        </span>
        <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur">
          <UsersRound className="size-3.5" aria-hidden="true" />
          {circle.memberCount}
        </span>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-2xl leading-tight tracking-tight text-foreground">
          <button
            type="button"
            onClick={onOpen}
            className="text-left outline-none transition-colors hover:text-primary focus-visible:text-primary"
          >
            {circle.name}
          </button>
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{circle.tagline}</p>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-start gap-2">
            <dt className="sr-only">Meeting rhythm</dt>
            <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <dd className="text-foreground/85">{circle.meetingInfo}</dd>
          </div>
          <div className="flex items-start gap-2">
            <dt className="sr-only">Area</dt>
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <dd className="text-muted-foreground">{circle.areaLabel}</dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {circle.host && (
              <MaskAvatar avatar={circle.host.avatar} size="sm" alt={`${circle.host.alias}'s mask`} />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Hosted by
              </p>
              <p className="truncate text-sm font-medium text-foreground">
                {circle.host?.alias ?? 'A neighbor'}
              </p>
            </div>
          </div>
          <AvatarStack members={otherMembers} max={3} size="xs" />
        </div>

        <div className="mt-4 flex items-center gap-2">
          {circle.isHost ? (
            <Button
              type="button"
              variant="outline"
              disabled
              className="h-10 flex-1 rounded-xl border-primary/30 bg-primary/10 text-primary"
            >
              <Check className="size-4" aria-hidden="true" />
              You host
            </Button>
          ) : circle.isMember ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => onToggleJoin(circle)}
              disabled={isWorking}
              aria-label={`Leave ${circle.name}`}
              className="h-10 flex-1 rounded-xl"
            >
              {isWorking ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              Joined
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => onToggleJoin(circle)}
              disabled={isWorking}
              className="h-10 flex-1 rounded-xl"
            >
              {isWorking ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <UsersRound className="size-4" aria-hidden="true" />
              )}
              Join circle
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpen}
            aria-label={`View ${circle.name} details`}
            className="size-10 shrink-0 rounded-xl text-muted-foreground hover:text-foreground"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </article>
  )
}
