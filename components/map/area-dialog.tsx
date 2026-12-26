'use client'

import { useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, apiFetch } from '@/lib/api'
import type { SelfProfileClient } from '@/lib/profile'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { LocationPicker, type AreaValue } from '@/components/map/location-picker'

export type AreaTarget = { lat: number; lng: number; label: string }

export function AreaDialog({
  open,
  onOpenChange,
  current,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  current: AreaTarget
  onSaved: (area: AreaTarget) => void
}) {
  if (!open) return null
  return <AreaDialogInner current={current} onOpenChange={onOpenChange} onSaved={onSaved} />
}

function AreaDialogInner({
  current,
  onOpenChange,
  onSaved,
}: {
  current: AreaTarget
  onOpenChange: (open: boolean) => void
  onSaved: (area: AreaTarget) => void
}) {
  const [area, setArea] = useState<AreaValue>({
    lat: current.lat,
    lng: current.lng,
    label: current.label,
  })
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function save() {
    setError(null)
    if (!Number.isFinite(area.lat) || !Number.isFinite(area.lng)) {
      setError('Choose an area on the map first.')
      return
    }
    setIsSaving(true)
    try {
      const result = await apiFetch<{ profile: SelfProfileClient }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          lat: area.lat,
          lng: area.lng,
          areaLabel: area.label || 'Your area',
        }),
      })
      const saved = result.profile
      toast.success('Your area moved. New sparks will find you here.')
      onSaved({
        lat: saved.lat ?? area.lat,
        lng: saved.lng ?? area.lng,
        label: saved.areaLabel || area.label,
      })
      onOpenChange(false)
    } catch (saveError) {
      setError(
        saveError instanceof ApiError ? saveError.message : 'We could not move your area. Try again.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl leading-tight font-normal tracking-tight">
            Move your area
          </DialogTitle>
          <DialogDescription className="leading-relaxed">
            Pick a neighborhood you spend time in. Your old sparks and conversations stay put — this
            only changes where new people can find you.
          </DialogDescription>
        </DialogHeader>

        <LocationPicker value={area} onChange={setArea} />

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="button" onClick={save} disabled={isSaving} className="rounded-xl">
            {isSaving ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {isSaving ? 'Saving…' : 'Save area'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
