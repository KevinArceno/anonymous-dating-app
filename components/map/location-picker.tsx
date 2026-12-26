'use client'

import { useEffect, useRef, useState } from 'react'
import { LocateFixed, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { PRIVACY_BLUR_METERS } from '@/lib/constants'
import { circlePolygon, coarsenCoords, type CoarseCoords } from '@/lib/geo'
import { MOTH_MAP_STYLE } from '@/lib/map-style'
import { loadMaplibre } from '@/lib/map-client'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { Map as MapLibreMap, GeoJSONSource } from 'maplibre-gl'

export type AreaValue = CoarseCoords & { label: string }

type MaplibreModule = typeof import('maplibre-gl')

export function LocationPicker({
  value,
  onChange,
  className,
}: {
  value: AreaValue
  onChange: (next: AreaValue) => void
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const maplibreRef = useRef<MaplibreModule | null>(null)
  const pinRef = useRef<import('maplibre-gl').Marker | null>(null)
  const [ready, setReady] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const requestSeq = useRef(0)
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    let cancelled = false
    let map: MapLibreMap | null = null
    let pinMarker: import('maplibre-gl').Marker | null = null

    loadMaplibre().then((maplibregl) => {
      if (cancelled || !containerRef.current) return
      maplibreRef.current = maplibregl
      const instance = new maplibregl.Map({
        container: containerRef.current,
        style: MOTH_MAP_STYLE,
        center: [value.lng, value.lat],
        zoom: 11.4,
        minZoom: 3,
        maxZoom: 17,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: { compact: true },
      })
      instance.scrollZoom.disable()
      instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
      map = instance
      mapRef.current = instance

      instance.on('load', () => {
        if (cancelled) return
        instance.addSource('privacy-blur', {
          type: 'geojson',
          data: circlePolygon({ lat: value.lat, lng: value.lng }, PRIVACY_BLUR_METERS) as never,
        })
        instance.addLayer({
          id: 'privacy-blur-fill',
          type: 'fill',
          source: 'privacy-blur',
          paint: { 'fill-color': '#ffa272', 'fill-opacity': 0.16 },
        })
        instance.addLayer({
          id: 'privacy-blur-line',
          type: 'line',
          source: 'privacy-blur',
          paint: {
            'line-color': '#ffa272',
            'line-width': 1.4,
            'line-opacity': 0.85,
            'line-dasharray': [2, 2],
          },
        })

        const pin = document.createElement('div')
        pin.setAttribute('aria-hidden', 'true')
        pin.className =
          'flex size-4 items-center justify-center rounded-full border-2 border-background bg-primary shadow-lg'
        pinMarker = new maplibregl.Marker({ element: pin, anchor: 'center' })
          .setLngLat([value.lng, value.lat])
          .addTo(instance)
        pinRef.current = pinMarker
        setReady(true)
      })

      instance.on('click', (event) => {
        const coords = coarsenCoords(event.lngLat.lat, event.lngLat.lng)
        requestSeq.current += 1
        const seq = requestSeq.current
        onChangeRef.current({ ...coords, label: 'Your area' })
        apiFetch<{ label: string | null; resolved: boolean }>('/api/geo/reverse', {
          method: 'POST',
          body: JSON.stringify(coords),
        })
          .then((result) => {
            if (seq !== requestSeq.current) return
            if (result.resolved && result.label) {
              onChangeRef.current({ ...coords, label: result.label })
            }
          })
          .catch(() => {
            /* the coarse point is still usable if the area lookup is unavailable */
          })
      })
    })

    return () => {
      cancelled = true
      pinMarker?.remove()
      map?.remove()
      mapRef.current = null
      pinRef.current = null
      setReady(false)
    }
    // The map is created once for this picker; subsequent moves are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!ready) return
    const map = mapRef.current
    if (!map) return
    const source = map.getSource('privacy-blur') as GeoJSONSource | undefined
    source?.setData(
      circlePolygon({ lat: value.lat, lng: value.lng }, PRIVACY_BLUR_METERS) as never
    )
    pinRef.current?.setLngLat([value.lng, value.lat])
  }, [ready, value.lat, value.lng])

  function useApproximateArea() {
    if (!('geolocation' in navigator)) {
      toast.error('This browser has no location service. Pick your area on the map instead.')
      return
    }
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Coarsening happens here, in the browser, before anything is sent.
        const coords = coarsenCoords(position.coords.latitude, position.coords.longitude)
        requestSeq.current += 1
        const seq = requestSeq.current
        onChangeRef.current({ ...coords, label: 'Your area' })
        setIsLocating(false)
        if (mapRef.current) {
          mapRef.current.easeTo({ center: [coords.lng, coords.lat], zoom: 11.8, duration: 700 })
        }
        apiFetch<{ label: string | null; resolved: boolean }>('/api/geo/reverse', {
          method: 'POST',
          body: JSON.stringify(coords),
        })
          .then((result) => {
            if (seq !== requestSeq.current) return
            if (result.resolved && result.label) {
              onChangeRef.current({ ...coords, label: result.label })
            }
          })
          .catch(() => {
            /* keep the coarse area if the lookup is unavailable */
          })
      },
      () => {
        setIsLocating(false)
        toast.error('We could not reach your location. Pick your area on the map instead.')
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 }
    )
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="relative h-64 overflow-hidden rounded-2xl border border-border bg-map-ink sm:h-72">
        <div ref={containerRef} className="h-full w-full" aria-label="Approximate area picker map" />
        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-map-ink/80 text-sm text-muted-foreground">
            Unfolding the map…
          </div>
        )}
        <Button
          type="button"
          size="sm"
          onClick={useApproximateArea}
          disabled={isLocating}
          className="absolute top-3 left-3 z-10 h-9 border border-border bg-background/85 text-foreground shadow-lg backdrop-blur hover:bg-background"
        >
          <LocateFixed className="size-4" aria-hidden="true" />
          {isLocating ? 'Finding your area…' : 'Use my approximate area'}
        </Button>
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden items-center gap-1.5 rounded-full border border-primary/25 bg-background/80 px-3 py-1.5 text-xs font-medium text-primary backdrop-blur sm:flex">
          <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          About 1 km of blur
        </div>
      </div>
      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden="true" />
        <span>
          Tap the map to move your area. Your position is rounded to a roughly one-kilometer grid
          before it leaves your browser, and it is rounded again on our side.
        </span>
      </p>
    </div>
  )
}
