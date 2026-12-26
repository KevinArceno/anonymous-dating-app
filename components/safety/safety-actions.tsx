'use client'

import { useState } from 'react'
import { Flag, ShieldBan } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, apiFetch } from '@/lib/api'
import { REPORT_REASONS, type ReportReason } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

export function SafetyActions({
  targetUserId,
  targetAlias,
  onBlocked,
  onReported,
  className,
}: {
  targetUserId: string
  targetAlias: string
  onBlocked?: () => void
  onReported?: () => void
  className?: string
}) {
  const [reportOpen, setReportOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)
  const [reason, setReason] = useState<ReportReason | ''>('')
  const [details, setDetails] = useState('')
  const [alsoBlock, setAlsoBlock] = useState(true)
  const [reportError, setReportError] = useState<string | null>(null)
  const [blockError, setBlockError] = useState<string | null>(null)
  const [isReporting, setIsReporting] = useState(false)
  const [isBlocking, setIsBlocking] = useState(false)

  function resetReport() {
    setReason('')
    setDetails('')
    setAlsoBlock(true)
    setReportError(null)
  }

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reason) {
      setReportError('Choose the closest reason so we know what happened.')
      return
    }
    setIsReporting(true)
    setReportError(null)
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({ targetUserId, reason, details }),
      })
      if (alsoBlock) {
        try {
          await apiFetch('/api/blocks', {
            method: 'POST',
            body: JSON.stringify({ targetUserId }),
          })
          toast.success(`Reported and blocked ${targetAlias}.`)
          onBlocked?.()
        } catch {
          toast.success('Report sent. We will take it from here.')
          toast.error('We could not block them just now. Try again from your profile.')
        }
      } else {
        toast.success('Report sent. We will take it from here.')
      }
      onReported?.()
      setReportOpen(false)
      resetReport()
    } catch (error) {
      setReportError(
        error instanceof ApiError ? error.message : 'We could not send that report. Please try again.'
      )
    } finally {
      setIsReporting(false)
    }
  }

  async function confirmBlock() {
    setIsBlocking(true)
    setBlockError(null)
    try {
      await apiFetch('/api/blocks', {
        method: 'POST',
        body: JSON.stringify({ targetUserId }),
      })
      toast.success(`Blocked ${targetAlias}.`)
      setBlockOpen(false)
      onBlocked?.()
    } catch (error) {
      setBlockError(error instanceof ApiError ? error.message : 'We could not block them. Please try again.')
    } finally {
      setIsBlocking(false)
    }
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-1', className)}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-foreground"
        onClick={() => {
          setReportOpen(true)
          setReportError(null)
        }}
      >
        <Flag className="size-3.5" aria-hidden="true" />
        Report
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-destructive"
        onClick={() => {
          setBlockOpen(true)
          setBlockError(null)
        }}
      >
        <ShieldBan className="size-3.5" aria-hidden="true" />
        Block
      </Button>

      <Dialog
        open={reportOpen}
        onOpenChange={(open) => {
          setReportOpen(open)
          if (!open) setReportError(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-normal leading-tight">
              Report {targetAlias}
            </DialogTitle>
            <DialogDescription>
              Tell us what happened. Reports are private and go to the Moth team, never to{' '}
              {targetAlias}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitReport} className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium text-foreground">What happened?</legend>
              <div className="grid gap-2">
                {REPORT_REASONS.map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background/40 px-3.5 py-3 text-sm text-foreground transition-colors hover:border-foreground/20 has-[:checked]:border-primary/60 has-[:checked]:bg-primary/10"
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={item.key}
                      checked={reason === item.key}
                      onChange={() => setReason(item.key)}
                      className="size-4 accent-[var(--primary)]"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor="report-details" className="text-sm font-medium text-foreground">
                Anything else? <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id="report-details"
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                maxLength={600}
                rows={3}
                placeholder="A sentence or two is plenty."
                className="min-h-20 rounded-xl border-input bg-background/50 px-3.5 py-2.5"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/40 px-3.5 py-3 text-sm">
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={(event) => setAlsoBlock(event.target.checked)}
                className="mt-0.5 size-4 accent-[var(--primary)]"
              />
              <span>
                <span className="font-medium text-foreground">Also block {targetAlias}</span>
                <span className="block text-muted-foreground">
                  They disappear from your map and circle lists. You can unblock later from your
                  profile.
                </span>
              </span>
            </label>

            {reportError && (
              <p role="alert" className="text-sm text-destructive">
                {reportError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setReportOpen(false)}
                disabled={isReporting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isReporting}>
                {isReporting ? 'Sending report…' : 'Send report'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={blockOpen} onOpenChange={setBlockOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-normal leading-tight">
              Block {targetAlias}?
            </DialogTitle>
            <DialogDescription>
              They will disappear from your map and circle lists. Neither of you will be able to
              send sparks or messages. You can undo this in You → Blocked.
            </DialogDescription>
          </DialogHeader>
          {blockError && (
            <p role="alert" className="text-sm text-destructive">
              {blockError}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setBlockOpen(false)}
              disabled={isBlocking}
            >
              Keep them visible
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="bg-destructive text-background hover:bg-destructive/90"
              onClick={confirmBlock}
              disabled={isBlocking}
            >
              {isBlocking ? 'Blocking…' : 'Block'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
