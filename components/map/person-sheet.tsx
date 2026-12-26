'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2, MapPin, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, apiFetch } from '@/lib/api'
import type { MapPerson } from '@/lib/types'
import { MaskAvatar } from '@/components/mask-avatar'
import { IntentChips } from '@/components/intent-chips'
import { PromptBlock } from '@/components/prompt-block'
import { SafetyActions } from '@/components/safety/safety-actions'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'

const fieldClass =
  'min-h-20 rounded-xl border-input bg-background/60 px-3.5 py-2.5 text-base leading-relaxed placeholder:text-muted-foreground/70 focus-visible:border-primary/60 dark:bg-background/60'

export function PersonSheet({
  person,
  open,
  onOpenChange,
  onChanged,
}: {
  person: MapPerson | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onChanged: () => void
}) {
  const [note, setNote] = useState('')
  const [pending, setPending] = useState(person?.sparked ?? false)
  const [matchedId, setMatchedId] = useState<number | null>(person?.matchConversationId ?? null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  if (!person) return null

  async function sendSpark(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!person) return
    setActionError(null)
    setIsWorking(true)
    try {
      const result = await apiFetch<{ status: 'pending' | 'matched'; conversationId: number | null }>(
        '/api/sparks',
        {
          method: 'POST',
          body: JSON.stringify({ targetUserId: person.userId, note: note.trim() || undefined }),
        }
      )
      if (result.status === 'matched') {
        setMatchedId(result.conversationId)
        toast.success('It’s mutual. Go say something.')
      } else {
        setPending(true)
        toast.success('Spark sent. They will only know if they feel it too.')
      }
      setNote('')
      onChanged()
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'The spark did not send. Please try again.'
      )
    } finally {
      setIsWorking(false)
    }
  }

  async function withdrawSpark() {
    if (!person) return
    setActionError(null)
    setIsWorking(true)
    try {
      await apiFetch(`/api/sparks?targetUserId=${encodeURIComponent(person.userId)}`, {
        method: 'DELETE',
      })
      setPending(false)
      toast.success('Spark withdrawn, quietly.')
      onChanged()
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'We could not withdraw that spark.'
      )
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-border bg-card p-0 text-card-foreground sm:max-w-[420px]"
      >
        <SheetHeader className="shrink-0 border-b border-border p-5 pr-12">
          <div className="flex items-start gap-4">
            <MaskAvatar
              avatar={person.avatar}
              size="xl"
              alt={`${person.alias}'s mask`}
              className="mt-1"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="font-serif text-3xl leading-none font-normal tracking-tight text-foreground">
                  {person.alias}
                </SheetTitle>
                {person.isPreview && (
                  <span className="rounded-full border border-sage/30 bg-sage/10 px-2 py-0.5 text-xs font-medium text-sage">
                    Sample profile
                  </span>
                )}
              </div>
              <SheetDescription className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {person.areaLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{person.distanceBand}</span>
              </SheetDescription>
            </div>
          </div>
          <IntentChips intents={person.intents} className="mt-4" />
        </SheetHeader>

        <div className="scrollbar-moth flex-1 space-y-6 overflow-y-auto p-5">
          {person.isPreview && (
            <p className="rounded-2xl border border-sage/20 bg-sage/10 p-3.5 text-sm leading-relaxed text-sage">
              This is a sample profile, here so you can feel how Moth works. Real people in your
              circles will appear on the map as they join.
            </p>
          )}

          {person.bio ? (
            <p className="text-base leading-relaxed text-foreground/90">{person.bio}</p>
          ) : (
            <p className="text-sm italic text-muted-foreground">
              A quiet profile. You will have to go first.
            </p>
          )}

          <PromptBlock promptKey={person.promptKey} answer={person.promptAnswer} />

          {person.sharedCircles.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Circles you share
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {person.sharedCircles.map((name) => (
                  <li
                    key={name}
                    className="rounded-full border border-dusk/25 bg-dusk/10 px-3 py-1 text-sm text-dusk"
                  >
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-background/50 p-4">
            {person.isPreview ? (
              <div>
                <p className="font-serif text-2xl leading-tight text-foreground">
                  Want to meet someone like {person.alias}?
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Sparks start with real people. Join a circle, and the map will start to fill with
                  your kind of crowd.
                </p>
                <Link
                  href="/circles"
                  className={buttonVariants({
                    size: 'lg',
                    className: 'mt-3 h-10 w-full rounded-xl text-sm',
                  })}
                >
                  Explore circles
                </Link>
              </div>
            ) : matchedId ? (
              <div>
                <p className="font-serif text-2xl leading-tight text-foreground">It&apos;s mutual.</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  You both felt a spark. The rest is up to you two.
                </p>
                <Link
                  href={`/sparks?c=${matchedId}`}
                  className={buttonVariants({
                    size: 'lg',
                    className: 'mt-3 h-10 w-full rounded-xl text-sm',
                  })}
                >
                  Open your chat
                </Link>
              </div>
            ) : pending ? (
              <div>
                <p className="font-serif text-2xl leading-tight text-foreground">Spark sent.</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  They will only know if they feel it too. Your note stays sealed until then.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3 h-10 w-full rounded-xl"
                  onClick={withdrawSpark}
                  disabled={isWorking}
                >
                  {isWorking && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  {isWorking ? 'Withdrawing…' : 'Withdraw spark'}
                </Button>
                {actionError && (
                  <p role="alert" className="mt-2 text-sm text-destructive">
                    {actionError}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={sendSpark} className="flex flex-col gap-3">
                <label htmlFor="spark-note" className="text-sm font-medium text-foreground">
                  Send a spark{' '}
                  <span className="font-normal text-muted-foreground">(optional note)</span>
                </label>
                <Textarea
                  id="spark-note"
                  value={note}
                  onChange={(event) => {
                    setNote(event.target.value)
                    if (actionError) setActionError(null)
                  }}
                  maxLength={140}
                  rows={3}
                  placeholder="Only revealed if the feeling is mutual."
                  className={fieldClass}
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Private until mutual.</span>
                  <span className="tabular-nums">{note.length}/140</span>
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="h-10 w-full rounded-xl"
                  disabled={isWorking}
                >
                  {isWorking ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  {isWorking ? 'Sending…' : 'Send a spark'}
                </Button>
                {actionError && (
                  <p role="alert" className="text-sm text-destructive">
                    {actionError}
                  </p>
                )}
              </form>
            )}
          </div>

          {!person.isPreview && (
            <div className="border-t border-border pt-3">
              <SafetyActions
                targetUserId={person.userId}
                targetAlias={person.alias}
                onBlocked={() => {
                  onOpenChange(false)
                  onChanged()
                }}
                onReported={() => {
                  onOpenChange(false)
                  onChanged()
                }}
              />
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
