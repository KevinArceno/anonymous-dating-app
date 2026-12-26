'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, apiFetch } from '@/lib/api'
import { CIRCLE_VIBES, type VibeKey } from '@/lib/constants'
import type { CircleSummary } from '@/lib/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

const inputClass =
  'h-11 rounded-xl border-input bg-background/60 px-3.5 text-base placeholder:text-muted-foreground/70 focus-visible:border-primary/60 dark:bg-background/60'
const textareaClass =
  'min-h-20 rounded-xl border-input bg-background/60 px-3.5 py-2.5 text-base leading-relaxed placeholder:text-muted-foreground/70 focus-visible:border-primary/60 dark:bg-background/60'

export function StartCircleDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (circle: CircleSummary) => void | Promise<void>
}) {
  if (!open) return null
  return <StartCircleDialogInner onOpenChange={onOpenChange} onCreated={onCreated} />
}

function StartCircleDialogInner({
  onOpenChange,
  onCreated,
}: {
  onOpenChange: (open: boolean) => void
  onCreated: (circle: CircleSummary) => void | Promise<void>
}) {
  const [name, setName] = useState('')
  const [tagline, setTagline] = useState('')
  const [meetingInfo, setMeetingInfo] = useState('')
  const [description, setDescription] = useState('')
  const [vibe, setVibe] = useState<VibeKey>('cafes')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const cleanName = name.trim()
    const cleanTagline = tagline.trim()
    const cleanMeeting = meetingInfo.trim()
    const cleanDescription = description.trim()

    if (cleanName.length < 3 || cleanName.length > 50) {
      setError('Give your circle a name between 3 and 50 characters.')
      return
    }
    if (cleanTagline.length < 8 || cleanTagline.length > 120) {
      setError('Describe the circle in 8–120 characters.')
      return
    }
    if (cleanMeeting.length < 4 || cleanMeeting.length > 120) {
      setError('Say when or where you might meet, in 4–120 characters.')
      return
    }
    if (cleanDescription && (cleanDescription.length < 10 || cleanDescription.length > 600)) {
      setError('The longer description should be 10–600 characters.')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await apiFetch<{ circle: CircleSummary }>('/api/circles', {
        method: 'POST',
        body: JSON.stringify({
          name: cleanName,
          tagline: cleanTagline,
          meetingInfo: cleanMeeting,
          description: cleanDescription,
          vibe,
        }),
      })
      toast.success('Your circle is live. Welcome, host.')
      await onCreated(result.circle)
      onOpenChange(false)
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'We could not start that circle just now. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl leading-tight font-normal tracking-tight">
            Start a circle
          </DialogTitle>
          <DialogDescription className="leading-relaxed">
            A small, specific reason to be in the same room. We will pin it to your approximate
            area so people nearby can find it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="circle-name">Circle name</FieldLabel>
            <Input
              id="circle-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (error) setError(null)
              }}
              maxLength={50}
              placeholder="Golden Hour Walkers"
              className={inputClass}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="circle-tagline">What it is, in one line</FieldLabel>
            <Input
              id="circle-tagline"
              value={tagline}
              onChange={(event) => {
                setTagline(event.target.value)
                if (error) setError(null)
              }}
              maxLength={120}
              placeholder="Slow loops through the neighborhood while the light is good."
              className={inputClass}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="circle-meeting">How it gathers</FieldLabel>
            <Input
              id="circle-meeting"
              value={meetingInfo}
              onChange={(event) => {
                setMeetingInfo(event.target.value)
                if (error) setError(null)
              }}
              maxLength={120}
              placeholder="Sundays around 5pm, weather willing"
              className={inputClass}
            />
            <FieldDescription>
              A rhythm is enough — you do not need to post an exact address.
            </FieldDescription>
          </Field>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-foreground">The mood</legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CIRCLE_VIBES.map((option) => (
                <label
                  key={option.key}
                  className="group cursor-pointer rounded-xl border border-border bg-background/40 p-1.5 transition-all hover:border-foreground/25 has-[:checked]:border-primary/70 has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40"
                >
                  <input
                    type="radio"
                    name="circle-vibe"
                    value={option.key}
                    checked={vibe === option.key}
                    onChange={() => setVibe(option.key)}
                    className="sr-only"
                  />
                  <span className="relative block aspect-[16/10] overflow-hidden rounded-lg bg-muted">
                    <Image
                      src={option.cover}
                      alt=""
                      fill
                      sizes="160px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </span>
                  <span className="mt-1.5 block px-1 pb-0.5 text-sm font-medium text-foreground">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <Field>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="circle-description">
                Anything else? <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <span className="text-xs tabular-nums text-muted-foreground">
                {description.length}/600
              </span>
            </div>
            <Textarea
              id="circle-description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value)
                if (error) setError(null)
              }}
              maxLength={600}
              rows={3}
              placeholder="Who it is for, what to bring, and how it usually goes."
              className={textareaClass}
            />
          </Field>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="h-10 rounded-xl px-5">
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="size-4" aria-hidden="true" />
              )}
              {isSubmitting ? 'Starting…' : 'Create circle'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
