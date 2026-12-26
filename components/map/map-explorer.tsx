'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR, { useSWRConfig } from 'swr'
import {
  EyeOff,
  Loader2,
  MapPin,
  RefreshCw,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { ApiError, fetcher } from '@/lib/api'
import { MAP_RADIUS_KM, PRIVACY_BLUR_METERS, getAccent, getAvatar } from '@/lib/constants'
import { circlePolygon } from '@/lib/geo'
import { MOTH_MAP_STYLE } from '@/lib/map-style'
import { loadMaplibre } from '@/lib/map-client'
import type { MapCircle, MapPerson, MapResponse } from '@/lib/types'
import { cn } from '@/lib/utils'
import { PersonSheet } from '@/components/map/person-sheet'
import { CircleSheet } from '@/components/map/circle-sheet'
import { AreaDialog, type AreaTarget } from '@/components/map/area-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import type { GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl'

type MaplibreModule = typeof import('maplibre-gl')

function createPersonElement(person: MapPerson, onSelect: (person: MapPerson) => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'moth-marker'
  button.setAttribute(
    'aria-label',
    `${person.alias}${person.isPreview ? ', sample profile' : ''}, ${person.distanceBand}. Open profile.`
  )

  const wrap = document.createElement('span')
  wrap.className = 'relative grid place-items-center'

  const halo = document.createElement('span')
  halo.className = 'pointer-events-none absolute size-12 rounded-full bg-primary/25 animate-halo'
  halo.setAttribute('aria-hidden', 'true')

  const card = document.createElement('span')
  card.className = 'moth-marker-card relative flex flex-col items-center gap-1'

  const frame = document.createElement('span')
  frame.className = cn(
    'relative block size-9 overflow-hidden rounded-full border-2 bg-muted shadow-[0_8px_24px_rgba(0,0,0,0.5)] sm:size-10',
    person.isPreview ? 'border-sage' : 'border-primary'
  )

  const image = document.createElement('img')
  image.src = getAvatar(person.avatar).src
  image.alt = ''
  image.width = 40
  image.height = 40
  image.loading = 'lazy'
  image.draggable = false
  image.className = 'size-full object-cover'

  const name = document.createElement('span')
  name.className =
    'rounded-full border border-border bg-background/90 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-foreground shadow-md backdrop-blur'
  name.textContent = person.alias
  if (person.isPreview) {
    const suffix = document.createElement('span')
    suffix.className = 'font-normal text-muted-foreground'
    suffix.textContent = ' · sample'
    name.append(suffix)
  }

  frame.append(image)
  card.append(frame, name)
  wrap.append(halo, card)
  button.append(wrap)

  button.addEventListener('click', (event) => {
    event.stopPropagation()
    onSelect(person)
  })
  return button
}

function createCircleElement(circle: MapCircle, onSelect: (circle: MapCircle) => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'moth-marker'
  button.setAttribute(
    'aria-label',
    `${circle.name}, ${circle.memberCount} ${circle.memberCount === 1 ? 'member' : 'members'}. Open circle.`
  )
  const accent = getAccent(circle.accent)

  const card = document.createElement('span')
  card.className = cn(
    'moth-marker-card flex items-center gap-1.5 rounded-full border bg-background/90 py-1.5 pr-2.5 pl-1.5 text-foreground shadow-lg backdrop-blur',
    accent.border
  )

  const badge = document.createElement('span')
  badge.className = cn('flex size-6 items-center justify-center rounded-full', accent.bg)
  badge.setAttribute('aria-hidden', 'true')
  const dot = document.createElement('span')
  dot.className = cn('size-2 rounded-full', accent.dot)
  badge.append(dot)

  const name = document.createElement('span')
  name.className = 'text-[11px] font-semibold whitespace-nowrap'
  name.textContent = circle.name

  const count = document.createElement('span')
  count.className = 'text-[11px] tabular-nums text-muted-foreground'
  count.textContent = String(circle.memberCount)

  card.append(badge, name, count)
  button.append(card)

  button.addEventListener('click', (event) => {
    event.stopPropagation()
    onSelect(circle)
  })
  return button
}

export function MapExplorer({
  viewer,
}: {
  viewer: { alias: string; avatar: string; lat: number; lng: number; areaLabel: string }
}) {
  const router = useRouter()
  const { mutate: globalMutate } = useSWRConfig()
  const { data, error, isLoading, mutate } = useSWR<MapResponse>('/api/map', fetcher, {
    refreshInterval: 30000,
    revalidateOnFocus: true,
  })

  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const maplibreRef = useRef<MaplibreModule | null>(null)
  const markersRef = useRef<Marker[]>([])
  const youMarkerRef = useRef<Marker | null>(null)
  const initialCenterRef = useRef<[number, number]>([viewer.lng, viewer.lat])

  const [ready, setReady] = useState(false)
  const [viewerArea, setViewerArea] = useState<AreaTarget>({
    lat: viewer.lat,
    lng: viewer.lng,
    label: viewer.areaLabel,
  })
  const [showPeople, setShowPeople] = useState(true)
  const [showCircles, setShowCircles] = useState(true)
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const [selectedCircleId, setSelectedCircleId] = useState<number | null>(null)
  const [areaOpen, setAreaOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    let map: MapLibreMap | null = null

    loadMaplibre().then((maplibregl) => {
      if (cancelled || !containerRef.current) return
      maplibreRef.current = maplibregl
      const center = initialCenterRef.current
      const instance = new maplibregl.Map({
        container: containerRef.current,
        style: MOTH_MAP_STYLE,
        center,
        zoom: 11.2,
        minZoom: 4,
        maxZoom: 17,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: { compact: true },
      })
      instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')
      map = instance
      mapRef.current = instance

      instance.on('load', () => {
        if (cancelled) return
        instance.addSource('viewer-blur', {
          type: 'geojson',
          data: circlePolygon(
            { lat: center[1], lng: center[0] },
            PRIVACY_BLUR_METERS
          ) as never,
        })
        instance.addLayer({
          id: 'viewer-blur-fill',
          type: 'fill',
          source: 'viewer-blur',
          paint: { 'fill-color': '#ffa272', 'fill-opacity': 0.09 },
        })
        instance.addLayer({
          id: 'viewer-blur-line',
          type: 'line',
          source: 'viewer-blur',
          paint: {
            'line-color': '#ffa272',
            'line-width': 1.2,
            'line-opacity': 0.45,
            'line-dasharray': [2, 2],
          },
        })

        const youEl = document.createElement('div')
        youEl.className = 'pointer-events-none flex flex-col items-center gap-1'
        const dot = document.createElement('span')
        dot.className =
          'size-3 rounded-full border-2 border-background bg-primary shadow-[0_0_0_5px_rgba(255,162,114,0.16)]'
        const label = document.createElement('span')
        label.className =
          'rounded-full border border-border bg-background/85 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-muted-foreground shadow backdrop-blur'
        label.textContent = 'You are around here'
        youEl.append(dot, label)

        youMarkerRef.current = new maplibregl.Marker({ element: youEl, anchor: 'top' })
          .setLngLat(center)
          .addTo(instance)
        setReady(true)
      })
    })

    return () => {
      cancelled = true
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
      youMarkerRef.current = null
      map?.remove()
      mapRef.current = null
      maplibreRef.current = null
      setReady(false)
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    const map = mapRef.current
    if (!map) return
    const source = map.getSource('viewer-blur') as GeoJSONSource | undefined
    source?.setData(
      circlePolygon({ lat: viewerArea.lat, lng: viewerArea.lng }, PRIVACY_BLUR_METERS) as never
    )
    youMarkerRef.current?.setLngLat([viewerArea.lng, viewerArea.lat])
  }, [ready, viewerArea.lat, viewerArea.lng])

  useEffect(() => {
    if (!ready) return
    const map = mapRef.current
    const maplibregl = maplibreRef.current
    if (!map || !maplibregl) return

    markersRef.current.forEach((marker) => marker.remove())
    markersRef.current = []
    if (!data) return

    if (showCircles) {
      for (const circle of data.circles) {
        const element = createCircleElement(circle, (selected) => {
          setSelectedPersonId(null)
          setSelectedCircleId(selected.id)
        })
        const marker = new maplibregl.Marker({
          element,
          anchor: 'center',
          offset: [0, -26],
        })
          .setLngLat([circle.mapLng, circle.mapLat])
          .addTo(map)
        markersRef.current.push(marker)
      }
    }

    if (showPeople) {
      for (const person of data.people) {
        const element = createPersonElement(person, (selected) => {
          setSelectedCircleId(null)
          setSelectedPersonId(selected.userId)
        })
        const marker = new maplibregl.Marker({ element, anchor: 'center' })
          .setLngLat([person.mapLng, person.mapLat])
          .addTo(map)
        markersRef.current.push(marker)
      }
    }
  }, [ready, data, showPeople, showCircles])

  function refreshMap() {
    void mutate()
    void globalMutate('/api/conversations')
  }

  function handleAreaSaved(next: AreaTarget) {
    setViewerArea(next)
    mapRef.current?.easeTo({ center: [next.lng, next.lat], zoom: 11.4, duration: 800 })
    refreshMap()
    router.refresh()
  }

  const selectedPerson = data?.people.find((person) => person.userId === selectedPersonId) ?? null
  const selectedCircle = data?.circles.find((circle) => circle.id === selectedCircleId) ?? null
  const isMapEmpty = Boolean(data && data.people.length === 0 && data.circles.length === 0)
  const showSampleNote =
    Boolean(data && data.realPeopleCount === 0 && data.people.length > 0) &&
    !selectedPersonId &&
    !selectedCircleId

  return (
    <div className="relative h-full w-full overflow-hidden bg-map-ink">
      <div
        ref={containerRef}
        className="h-full w-full"
        role="application"
        aria-label="Map of people and circles near you"
      />

      {!ready && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-map-ink">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Unfolding the map…
          </div>
        </div>
      )}

      <div className="absolute top-4 left-4 z-20 flex max-w-[calc(100%-2rem)] flex-col items-start gap-2">
        <button
          type="button"
          onClick={() => setAreaOpen(true)}
          aria-label={`Your approximate area is ${viewerArea.label || 'your area'}. Change area.`}
          className="inline-flex items-center gap-2.5 rounded-full border border-border bg-background/90 py-2 pr-4 pl-2.5 text-left shadow-lg backdrop-blur transition-colors hover:bg-background"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
            <MapPin className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block max-w-52 truncate text-sm font-medium text-foreground">
              {viewerArea.label || 'Your area'}
            </span>
            <span className="block text-[11px] text-muted-foreground">
              ~1 km blur · tap to change
            </span>
          </span>
        </button>

        <div
          role="group"
          aria-label="Map layers"
          className="inline-flex w-fit items-center gap-0.5 rounded-full border border-border bg-background/90 p-1 shadow-lg backdrop-blur"
        >
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={showPeople}
            onClick={() => setShowPeople((value) => !value)}
            className={cn(
              'h-8 rounded-full px-3 text-xs font-medium',
              showPeople
                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            <UserRound className="size-3.5" aria-hidden="true" />
            People
            <span className="tabular-nums opacity-70">{data?.people.length ?? 0}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-pressed={showCircles}
            onClick={() => setShowCircles((value) => !value)}
            className={cn(
              'h-8 rounded-full px-3 text-xs font-medium',
              showCircles
                ? 'bg-sage text-sage-foreground hover:bg-sage/90'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            <UsersRound className="size-3.5" aria-hidden="true" />
            Circles
            <span className="tabular-nums opacity-70">{data?.circles.length ?? 0}</span>
          </Button>
        </div>
      </div>

      <div className="pointer-events-none absolute top-4 right-4 z-20 hidden items-center gap-2 rounded-full border border-border bg-background/85 px-3 py-2 text-xs font-medium text-muted-foreground shadow-lg backdrop-blur sm:flex">
        <EyeOff className="size-3.5 text-sage" aria-hidden="true" />
        Locations stay approximate
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden items-center gap-2 rounded-full border border-border bg-background/85 px-3 py-2 text-xs text-muted-foreground shadow-lg backdrop-blur sm:flex">
        <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
        Person
        <span className="mx-0.5 h-3 w-px bg-border" aria-hidden="true" />
        <span className="size-2 rounded-full bg-sage" aria-hidden="true" />
        Circle
      </div>

      {showSampleNote && (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 hidden justify-center px-4 md:flex">
          <p className="max-w-lg rounded-full border border-border bg-background/90 px-4 py-2 text-center text-xs leading-relaxed text-muted-foreground shadow-lg backdrop-blur">
            Sample profiles are shown while Moth wakes up in Chicago. Join a circle to meet real
            people nearby.
          </p>
        </div>
      )}

      {isMapEmpty && (
        <div className="absolute bottom-6 left-1/2 z-20 w-[min(440px,calc(100%-2rem))] -translate-x-1/2 rounded-2xl border border-border bg-card/95 p-4 shadow-2xl backdrop-blur">
          <p className="font-serif text-2xl leading-tight text-foreground">
            A quiet corner tonight.
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            No one is on the map within {MAP_RADIUS_KM} km yet. Move your area toward Chicago, or
            start a circle and let people find you.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setAreaOpen(true)}
              className="rounded-lg"
            >
              Adjust my area
            </Button>
            <Link
              href="/circles"
              className={buttonVariants({ variant: 'outline', size: 'sm', className: 'rounded-lg' })}
            >
              Explore circles
            </Link>
          </div>
        </div>
      )}

      {error && !data && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 text-center shadow-2xl">
            <p className="font-serif text-2xl leading-tight text-foreground">
              The map slipped away.
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {error instanceof ApiError
                ? error.message
                : 'We could not load your corner of the city.'}
            </p>
            <Button type="button" className="mt-4 rounded-xl" onClick={() => void mutate()}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
          </div>
        </div>
      )}

      {isLoading && !data && !error && (
        <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-center px-4">
          <div className="flex items-center gap-2 rounded-full border border-border bg-background/90 px-3.5 py-2 text-xs text-muted-foreground shadow-lg backdrop-blur">
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            Listening for sparks nearby…
          </div>
        </div>
      )}

      <PersonSheet
        key={selectedPerson?.userId ?? 'no-person'}
        person={selectedPerson}
        open={Boolean(selectedPerson)}
        onOpenChange={(open) => {
          if (!open) setSelectedPersonId(null)
        }}
        onChanged={refreshMap}
      />
      <CircleSheet
        key={selectedCircle?.id ?? 'no-circle'}
        circle={selectedCircle}
        open={Boolean(selectedCircle)}
        onOpenChange={(open) => {
          if (!open) setSelectedCircleId(null)
        }}
        onChanged={refreshMap}
      />
      <AreaDialog
        open={areaOpen}
        onOpenChange={setAreaOpen}
        current={viewerArea}
        onSaved={handleAreaSaved}
      />
    </div>
  )
}
