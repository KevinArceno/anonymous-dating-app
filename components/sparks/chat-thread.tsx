'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import { ArrowLeft, Loader2, Send } from 'lucide-react'
import { ApiError, apiFetch, fetcher } from '@/lib/api'
import { clockTime } from '@/lib/geo'
import type { ConversationThread } from '@/lib/types'
import { cn } from '@/lib/utils'
import { MaskAvatar } from '@/components/mask-avatar'
import { SafetyActions } from '@/components/safety/safety-actions'
import { Button } from '@/components/ui/button'

function dayLabel(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return 'Today'
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export function ChatThread({
  conversationId,
  onBack,
  onConversationsChanged,
}: {
  conversationId: number
  onBack: () => void
  onConversationsChanged: () => void
}) {
  const { data, error, isLoading, mutate } = useSWR<ConversationThread>(
    `/api/conversations/${conversationId}/messages`,
    fetcher,
    { refreshInterval: 2500, revalidateOnFocus: true }
  )
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const messageCount = data?.messages.length ?? 0
  const conversationKey = data?.conversation.id

  useEffect(() => {
    if (!data) return
    onConversationsChanged()
    // Refresh the list only when the thread's identity or message count changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationKey, messageCount])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messageCount, conversationId])

  const closed = error instanceof ApiError && error.status === 403

  async function sendMessage() {
    const body = draft.trim()
    if (!body || isSending || closed) return
    setSendError(null)
    setIsSending(true)
    try {
      await apiFetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      })
      setDraft('')
      await mutate()
      onConversationsChanged()
    } catch (sendFailure) {
      setSendError(
        sendFailure instanceof ApiError
          ? sendFailure.message
          : 'That message did not send. Please try again.'
      )
      if (sendFailure instanceof ApiError && sendFailure.status === 403) {
        void mutate()
      }
    } finally {
      setIsSending(false)
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      if (event.nativeEvent.isComposing || event.keyCode === 229) return
      event.preventDefault()
      void sendMessage()
    }
  }

  if (!data && isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Opening the thread…
        </div>
      </div>
    )
  }

  if (!data && error) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="font-serif text-3xl leading-tight text-foreground">
          {closed ? 'This conversation is closed.' : 'This thread slipped away.'}
        </p>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {error instanceof ApiError
            ? error.message
            : 'We could not open this conversation just now.'}
        </p>
        <Button type="button" variant="outline" className="mt-4 rounded-xl" onClick={onBack}>
          Back to sparks
        </Button>
      </div>
    )
  }

  if (!data) return null

  const { partner, id: threadId } = data.conversation
  let previousDay = ''

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border p-3 sm:p-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            aria-label="Back to conversations"
            className="shrink-0 md:hidden"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Button>
          <MaskAvatar avatar={partner.avatar} size="md" alt={`${partner.alias}'s mask`} />
          <div className="min-w-0">
            <p className="truncate font-serif text-xl leading-none text-foreground">
              {partner.alias}
            </p>
            <p className="mt-1 truncate text-xs text-muted-foreground">{partner.areaLabel}</p>
          </div>
        </div>
        <SafetyActions
          targetUserId={partner.userId}
          targetAlias={partner.alias}
          className="shrink-0"
          onBlocked={() => {
            onConversationsChanged()
            onBack()
          }}
          onReported={() => onConversationsChanged()}
        />
      </header>

      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={`Conversation with ${partner.alias}`}
        className="scrollbar-moth min-h-0 flex-1 overflow-y-auto bg-background/30"
      >
        {data.messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center">
            <MaskAvatar avatar={partner.avatar} size="xl" alt="" />
            <p className="mt-4 font-serif text-2xl leading-tight text-foreground">
              You both felt it.
            </p>
            <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
              One of you has to go first. A plain “hi” is a perfectly good start. Your notes from
              the sparks are somewhere above.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 p-4">
            {data.messages.map((message) => {
              const mine = message.senderId === data.viewerId
              const day = new Date(message.createdAt).toDateString()
              const showDay = day !== previousDay
              previousDay = day
              return (
                <Fragment key={message.id}>
                  {showDay && (
                    <p className="my-2 text-center text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                      {dayLabel(message.createdAt)}
                    </p>
                  )}
                  <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                    <div className={cn('max-w-[82%]', mine ? 'text-right' : 'text-left')}>
                      <p
                        className={cn(
                          'inline-block rounded-2xl px-3.5 py-2.5 text-left text-sm leading-relaxed whitespace-pre-wrap',
                          mine
                            ? 'rounded-br-md bg-primary text-primary-foreground'
                            : 'rounded-bl-md border border-border bg-card text-card-foreground'
                        )}
                      >
                        {message.body}
                      </p>
                      <time
                        dateTime={message.createdAt}
                        className="mt-1 block px-1 text-[11px] text-muted-foreground"
                      >
                        {clockTime(message.createdAt)}
                      </time>
                    </div>
                  </div>
                </Fragment>
              )
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border p-3">
        {closed ? (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
          >
            This conversation is closed. You can head back to your sparks.
          </p>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void sendMessage()
            }}
            className="flex items-end gap-2"
          >
            <label htmlFor={`chat-message-${threadId}`} className="sr-only">
              Message {partner.alias}
            </label>
            <textarea
              id={`chat-message-${threadId}`}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value)
                if (sendError) setSendError(null)
              }}
              onKeyDown={handleKeyDown}
              maxLength={800}
              rows={1}
              placeholder={`Write to ${partner.alias}…`}
              className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-input bg-background/60 px-3.5 py-2.5 text-base leading-relaxed outline-none placeholder:text-muted-foreground/70 focus-visible:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-background/60"
            />
            <Button
              type="submit"
              size="icon-lg"
              disabled={!draft.trim() || isSending}
              aria-label="Send message"
              className="size-10 shrink-0 rounded-xl"
            >
              {isSending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="size-4" aria-hidden="true" />
              )}
            </Button>
          </form>
        )}
        {sendError && !closed && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {sendError}
          </p>
        )}
        {!closed && (
          <p className="mt-2 hidden text-[11px] text-muted-foreground sm:block">
            Enter to send · Shift + Enter for a new line · Be kind, stay curious.
          </p>
        )}
      </div>
    </div>
  )
}
