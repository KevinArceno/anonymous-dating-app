'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { CalendarDays, Check, Loader2, MapPin, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, apiFetch } from '@/lib/api'
import { getAccent } from '@/lib/constants'
import type { MapCircle } from '@/lib/types'
import { cn } from '@/lib/utils'
import { AvatarStack, MaskAvatar } from '@/components/mask-avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

export function CircleSheet({
  circle,
  open,
  onOpenChange,
  onChanged,
}: {
  circle: MapCircle | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onChanged: () => void
}) {
  const [override, setOverride] = useState<boolean | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!circle) return null
  const joined = override ?? circle.isMember
  const accent = getAccent(circle.accent)
  const otherMembers = circle.members.filter((member) => member.userId !== circle.host?.userId)

  async function toggleMembership() {
    if (!circle) return
    if (circle.isHost) return
    setError(null)
    setIsWorking(true)
    try {
      if (joined) {
        await apiFetch(`/api/circles/${circle.id}/membership`, { method: 'DELETE' })
        setOverride(false)
        toast.success(`You left ${circle.name}.`)
      } else {
        await apiFetch(`/api/circles/${circle.id}/membership`, { method: 'POST' })
        setOverride(true)
        toast.success(`You’re in. Welcome to ${circle.name}.`)
      }
      onChanged()
    } catch (actionError) {
      setError(
        actionError instanceof ApiError ? actionError.message : 'We could not update that just now.'
      )
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden border-l border-border bg-card p-0 text-card-foreground sm:max-w-[420px]"
      >
        <div className="relative h-44 shrink-0">
          <Image
            src={circle.cover}
            alt={`${circle.name} cover`}
            fill
            sizes="420px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/25 to-background/40" />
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

        <div className="scrollbar-moth flex-1 overflow-y-auto p-5">
          <SheetHeader className="gap-2 p-0 pr-8">
            <SheetTitle className="font-serif text-3xl leading-tight font-normal tracking-tight text-foreground">
              {circle.name}
            </SheetTitle>
            <SheetDescription className="text-base leading-relaxed text-muted-foreground">
              {circle.tagline}
            </SheetDescription>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden="true" />
                {circle.areaLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UsersRound className="size-4" aria-hidden="true" />
                {circle.memberCount} {circle.memberCount === 1 ? 'member' : 'members'}
              </span>
            </div>
          </SheetHeader>

          <div className="mt-5 space-y-5">
            <p className="text-sm leading-relaxed text-foreground/90">{circle.description}</p>

            <div className="flex items-start gap-3 rounded-2xl border border-border bg-background/50 p-4">
              <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  How it gathers
                </p>
                <p className="mt-1 text-sm font-medium text-foreground">{circle.meetingInfo}</p>
              </div>
            </div>

            {circle.host && (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <MaskAvatar
                    avatar={circle.host.avatar}
                    size="md"
                    alt={`${circle.host.alias}'s mask`}
                  />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Hosted by
                    </p>
                    <p className="text-sm font-medium text-foreground">{circle.host.alias}</p>
                  </div>
                </div>
                <AvatarStack members={otherMembers} max={4} size="sm" />
              </div>
            )}

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Around the table
              </p>
              {circle.members.length > 0 ? (
                <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {circle.members.slice(0, 10).map((member) => (
                    <li
                      key={member.userId}
                      className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-background/40 px-2.5 py-2"
                    >
                      <MaskAvatar avatar={member.avatar} size="xs" />
                      <span className="truncate text-sm text-foreground">{member.alias}</span>
                      {member.userId === circle.host?.userId && (
                        <span className="ml-auto shrink-0 text-[11px] font-semibold uppercase tracking-wider text-primary">
                          Host
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  No one else has found this circle yet. You could be first.
                </p>
              )}
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="space-y-2">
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
                  onClick={toggleMembership}
                  disabled={isWorking}
                  className="h-11 w-full rounded-xl"
                >
                  {isWorking && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  {isWorking ? 'Leaving…' : 'Leave circle'}
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={toggleMembership}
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
              <Link
                href="/circles"
                className={buttonVariants({
                  variant: 'ghost',
                  className: 'h-10 w-full rounded-xl text-muted-foreground',
                })}
              >
                See all circles
              </Link>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
