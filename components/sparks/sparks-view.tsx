'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Loader2, RefreshCw, Sparkles, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, apiFetch, fetcher } from '@/lib/api'
import { relativeTime } from '@/lib/geo'
import type { ConversationsResponse, PendingSpark } from '@/lib/types'
import { cn } from '@/lib/utils'
import { MaskAvatar } from '@/components/mask-avatar'
import { ChatThread } from '@/components/sparks/chat-thread'
import { Button, buttonVariants } from '@/components/ui/button'

const panelHeight =
  'h-[calc(100dvh-17rem)] min-h-[440px] md:h-[calc(100dvh-14rem)] md:min-h-[460px]'

export function SparksView({ initialConversationId }: { initialConversationId: number | null }) {
  const { data, error, isLoading, mutate } = useSWR<ConversationsResponse>(
    '/api/conversations',
    fetcher,
    { refreshInterval: 4000, revalidateOnFocus: true }
  )
  const [selectedId, setSelectedId] = useState<number | null>(initialConversationId)
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null)

  const matches = data?.matches ?? []
  const pending = data?.pending ?? []
  const nothingWaiting = matches.length === 0 && pending.length === 0

  async function withdrawPending(spark: PendingSpark) {
    setWithdrawingId(spark.userId)
    try {
      await apiFetch(`/api/sparks?targetUserId=${encodeURIComponent(spark.userId)}`, {
        method: 'DELETE',
      })
      toast.success('Spark withdrawn, quietly.')
      await mutate()
    } catch (withdrawError) {
      toast.error(
        withdrawError instanceof ApiError
          ? withdrawError.message
          : 'We could not withdraw that spark.'
      )
    } finally {
      setWithdrawingId(null)
    }
  }

  return (
    <>
      <header className="mb-6 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          The quiet part
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-[1.04] tracking-tight text-foreground sm:text-5xl">
          Sparks &amp; <em className="text-primary">conversations</em>
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          A spark stays private until it is mutual. When it is, the conversation opens here with
          both notes already on the table.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[330px_minmax(0,1fr)]">
        <aside
          aria-label="Your sparks"
          className={cn(
            'flex-col overflow-hidden rounded-3xl border border-border bg-card/70',
            panelHeight,
            selectedId !== null ? 'hidden md:flex' : 'flex'
          )}
        >
          <div className="shrink-0 border-b border-border px-4 py-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Mutual sparks
              <span className="ml-2 text-foreground/60">{matches.length}</span>
            </h2>
          </div>

          <div className="scrollbar-moth min-h-0 flex-1 overflow-y-auto p-3">
            {isLoading && !data && (
              <div className="space-y-3" aria-hidden="true">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="h-16 animate-pulse rounded-2xl bg-muted/60" />
                ))}
              </div>
            )}

            {error && !data && (
              <div className="flex flex-col items-center p-4 text-center">
                <RefreshCw className="size-5 text-primary" aria-hidden="true" />
                <p className="mt-2 font-serif text-xl leading-tight text-foreground">
                  We lost the thread.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your sparks are still safe. Try loading them again.
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="mt-3 rounded-lg"
                  onClick={() => void mutate()}
                >
                  Try again
                </Button>
              </div>
            )}

            {data && nothingWaiting && (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-border p-5 text-center">
                <Sparkles className="size-5 text-primary" aria-hidden="true" />
                <p className="mt-2 font-serif text-xl leading-tight text-foreground">
                  Nothing waiting. Yet.
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Sparks you send wait here quietly. When one is mutual, it moves up into a
                  conversation.
                </p>
                <Link
                  href="/map"
                  className={buttonVariants({ size: 'sm', className: 'mt-3 rounded-lg' })}
                >
                  Open the map
                </Link>
              </div>
            )}

            {data && matches.length > 0 && (
              <ul className="space-y-1">
                {matches.map((match) => {
                  const active = selectedId === match.id
                  const preview = match.lastMessage
                    ? `${match.lastMessage.fromMe ? 'You: ' : ''}${match.lastMessage.body}`
                    : 'A quiet beginning. Say hello.'
                  return (
                    <li key={match.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(match.id)}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors',
                          active
                            ? 'bg-primary/10 ring-1 ring-primary/40'
                            : 'hover:bg-accent/60'
                        )}
                      >
                        <MaskAvatar
                          avatar={match.partner.avatar}
                          size="md"
                          alt={`${match.partner.alias}'s mask`}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-medium text-foreground">
                              {match.partner.alias}
                            </span>
                            <span className="shrink-0 text-[11px] text-muted-foreground">
                              {relativeTime(match.lastMessageAt ?? match.createdAt)}
                            </span>
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                'truncate text-sm',
                                match.unreadCount > 0
                                  ? 'font-medium text-foreground'
                                  : 'text-muted-foreground'
                              )}
                            >
                              {preview}
                            </span>
                            {match.unreadCount > 0 && (
                              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
                                {match.unreadCount}
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            {data && matches.length === 0 && !nothingWaiting && (
              <p className="px-1 text-sm text-muted-foreground">
                No mutual sparks yet. They will appear here the moment someone feels it too.
              </p>
            )}

            {data && pending.length > 0 && (
              <div className="mt-4 border-t border-border pt-4">
                <h3 className="px-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Waiting in the quiet
                  <span className="ml-2 text-foreground/60">{pending.length}</span>
                </h3>
                <ul className="mt-2 space-y-1">
                  {pending.map((spark) => (
                    <li
                      key={spark.userId}
                      className="rounded-2xl border border-border/70 bg-background/40 p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <MaskAvatar
                          avatar={spark.avatar}
                          size="sm"
                          alt={`${spark.alias}'s mask`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {spark.alias}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {spark.areaLabel} · {relativeTime(spark.createdAt)}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void withdrawPending(spark)}
                          disabled={withdrawingId === spark.userId}
                          aria-label={`Withdraw spark to ${spark.alias}`}
                          className="h-7 shrink-0 rounded-lg px-2 text-muted-foreground hover:text-destructive"
                        >
                          {withdrawingId === spark.userId ? (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Undo2 className="size-3.5" aria-hidden="true" />
                          )}
                          Withdraw
                        </Button>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {spark.note ? (
                          <span className="italic">“{spark.note}”</span>
                        ) : (
                          <span className="italic">No note attached.</span>
                        )}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Sealed until they feel it too.
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>

        <section
          aria-label="Conversation"
          className={cn(
            'min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-card',
            panelHeight,
            selectedId === null ? 'hidden md:flex' : 'flex'
          )}
        >
          {selectedId === null ? (
            <div className="flex h-full flex-col items-center justify-center px-8 text-center">
              <span className="flex size-14 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
                <Sparkles className="size-6" aria-hidden="true" />
              </span>
              <p className="mt-4 max-w-sm font-serif text-3xl leading-tight text-foreground">
                The quiet before the first message.
              </p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                When a spark is mutual, the conversation opens here with both notes already on the
                table. No cold open, no guessing.
              </p>
            </div>
          ) : (
            <ChatThread
              key={selectedId}
              conversationId={selectedId}
              onBack={() => setSelectedId(null)}
              onConversationsChanged={() => void mutate()}
            />
          )}
        </section>
      </div>
    </>
  )
}
