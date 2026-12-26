'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Plus, RefreshCw, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, apiFetch, fetcher } from '@/lib/api'
import type { CircleSummary } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { CircleCard } from '@/components/circles/circle-card'
import { CircleDetailDialog } from '@/components/circles/circle-detail-dialog'
import { StartCircleDialog } from '@/components/circles/start-circle-dialog'

export function CirclesView() {
  const { data, error, isLoading, mutate } = useSWR<{ circles: CircleSummary[] }>(
    '/api/circles',
    fetcher,
    { revalidateOnFocus: true }
  )
  const [startOpen, setStartOpen] = useState(false)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [workingId, setWorkingId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const circles = data?.circles ?? []
  const detail = circles.find((circle) => circle.id === detailId) ?? null

  async function toggleMembership(circle: CircleSummary) {
    if (circle.isHost) return
    setWorkingId(circle.id)
    setActionError(null)
    try {
      if (circle.isMember) {
        await apiFetch(`/api/circles/${circle.id}/membership`, { method: 'DELETE' })
        toast.success(`You left ${circle.name}.`)
      } else {
        await apiFetch(`/api/circles/${circle.id}/membership`, { method: 'POST' })
        toast.success(`You’re in. Welcome to ${circle.name}.`)
      }
      await mutate()
    } catch (membershipError) {
      const message =
        membershipError instanceof ApiError
          ? membershipError.message
          : 'We could not update your circle just now.'
      setActionError(message)
      toast.error(message)
    } finally {
      setWorkingId(null)
    }
  }

  async function handleCreated(circle: CircleSummary) {
    await mutate(
      (current) =>
        current
          ? { circles: [...current.circles, circle] }
          : { circles: [circle] },
      { revalidate: false }
    )
    await mutate()
  }

  function openDetail(circle: CircleSummary) {
    setActionError(null)
    setDetailId(circle.id)
  }

  return (
    <>
      <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Gatherings
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-[1.02] tracking-tight text-foreground sm:text-5xl">
            Find your people,
            <br />
            <em className="text-primary">not just your person.</em>
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
            Small local circles for people who would rather meet through something real. Join one,
            or start the gathering you wish already existed.
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          onClick={() => setStartOpen(true)}
          className="h-11 shrink-0 rounded-xl px-5"
        >
          <Plus className="size-4" aria-hidden="true" />
          Start a circle
        </Button>
      </header>

      {isLoading && !data && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[460px] animate-pulse rounded-3xl border border-border bg-card/60"
            />
          ))}
        </div>
      )}

      {error && !data && (
        <div className="flex flex-col items-center rounded-3xl border border-border bg-card p-8 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <RefreshCw className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-3xl leading-tight text-foreground">
            The circles are hiding.
          </p>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            We could not load the gatherings just now. Give it another try.
          </p>
          <Button type="button" className="mt-4 rounded-xl" onClick={() => void mutate()}>
            Try again
          </Button>
        </div>
      )}

      {data && circles.length === 0 && (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UsersRound className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-3xl leading-tight text-foreground">
            No circles in your corner yet.
          </p>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Somebody has to go first. Start the gathering you wish was already here, and people
            nearby will find it.
          </p>
          <Button
            type="button"
            className="mt-4 rounded-xl"
            onClick={() => setStartOpen(true)}
          >
            <Plus className="size-4" aria-hidden="true" />
            Start a circle
          </Button>
        </div>
      )}

      {data && circles.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {circles.map((circle, index) => (
            <CircleCard
              key={circle.id}
              circle={circle}
              onOpen={() => openDetail(circle)}
              onToggleJoin={toggleMembership}
              isWorking={workingId === circle.id}
              eager={index === 0}
            />
          ))}
        </div>
      )}

      <StartCircleDialog
        open={startOpen}
        onOpenChange={setStartOpen}
        onCreated={handleCreated}
      />
      <CircleDetailDialog
        circle={detail}
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetailId(null)
        }}
        onToggleJoin={toggleMembership}
        isWorking={workingId === detail?.id}
        error={detail ? actionError : null}
      />
    </>
  )
}
