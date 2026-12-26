'use client'

import Image from 'next/image'
import { CalendarDays, Check, Loader2, MapPin, UsersRound } from 'lucide-react'
import { getAccent } from '@/lib/constants'
import type { CircleSummary } from '@/lib/types'
import { cn } from '@/lib/utils'
import { MaskAvatar } from '@/components/mask-avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export function CircleDetailDialog({
  circle,
  open,
  onOpenChange,
  onToggleJoin,
  isWorking,
  error,
}: {
  circle: CircleSummary | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onToggleJoin: (circle: CircleSummary) => void
  isWorking: boolean
  error: string | null
}) {
  if (!circle) return null
  const accent = getAccent(circle.accent)
  const joined = circle.isMember

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto bg-card p-0 sm:max-w-lg">
        <div className="relative h-40 shrink-0">
          <Image
            src={circle.cover}
            alt=""
            fill
            sizes="512px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/25 to-background/35" />
          <span
            className={cn(
              'absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur',
              accent.border,
              accent.bg,
              accent.text
            )}
          >
            <span className={cn('size-1.5 rounded-full', accent.dot)} aria-hidden="true" />
            {circle.interest}
          </span>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <DialogHeader className="gap-2 text-left">
            <DialogTitle className="font-serif text-3xl leading-tight font-normal tracking-tight">
              {circle.name}
            </DialogTitle>
            <DialogDescription className="text-base leading-relaxed">
              {circle.tagline}
            </DialogDescription>
          </DialogHeader>

          <p className="text-sm leading-relaxed text-foreground/90">{circle.description}</p>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-background/40 p-3">
              <CalendarDays className="size-4 text-primary" aria-hidden="true" />
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Meets
              </p>
              <p className="mt-0.5 text-sm text-foreground">{circle.meetingInfo}</p>
            </div>
            <div className="rounded-xl border border-border bg-background/40 p-3">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Area
              </p>
              <p className="mt-0.5 text-sm text-foreground">{circle.areaLabel}</p>
            </div>
          </div>

          {circle.host && (
            <div className="flex items-center gap-3">
              <MaskAvatar
                avatar={circle.host.avatar}
                size="md"
                alt={`${circle.host.alias}'s mask`}
              />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  Hosted by
                </p>
                <p className="text-sm font-medium text-foreground">{circle.host.alias}</p>
              </div>
              <span className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <UsersRound className="size-4" aria-hidden="true" />
                {circle.memberCount} {circle.memberCount === 1 ? 'member' : 'members'}
              </span>
            </div>
          )}

          {circle.members.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {circle.members.slice(0, 10).map((member) => (
                <li
                  key={member.userId}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background/40 py-1 pr-3 pl-1"
                >
                  <MaskAvatar avatar={member.avatar} size="xs" />
                  <span className="text-sm text-foreground">{member.alias}</span>
                  {member.userId === circle.host?.userId && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                      Host
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          {circle.isHost ? (
            <Button
              type="button"
              variant="outline"
              disabled
              className="h-11 w-full rounded-xl border-primary/30 bg-primary/10 text-primary"
            >
              <Check className="size-4" aria-hidden="true" />
              You host this circle
            </Button>
          ) : joined ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => onToggleJoin(circle)}
              disabled={isWorking}
              className="h-11 w-full rounded-xl"
            >
              {isWorking && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {isWorking ? 'Leaving…' : 'Leave circle'}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => onToggleJoin(circle)}
              disabled={isWorking}
              className="h-11 w-full rounded-xl"
            >
              {isWorking ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <UsersRound className="size-4" aria-hidden="true" />
              )}
              {isWorking ? 'Joining…' : 'Join circle'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
