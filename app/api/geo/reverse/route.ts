import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth-server'
import { parseCoords } from '@/lib/validation'

const globalForGeo = globalThis as unknown as { mothAreaCache?: Map<string, string> }

function deriveAreaLabel(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null
  const address = (payload as { address?: Record<string, string> }).address
  if (!address) return null

  const place =
    address.neighbourhood ||
    address.suburb ||
    address.city_district ||
    address.quarter ||
    address.hamlet ||
    address.town ||
    address.village
  const city = address.city || address.town || address.village || address.municipality || address.county

  let label = place && city && place !== city ? `${place}, ${city}` : place || city || null
  if (!label) return null
  if (label.length > 60) label = label.slice(0, 57).trimEnd() + '…'
  return label
}

export async function POST(request: Request) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const coords = parseCoords(data?.lat, data?.lng)
  if (!coords) return NextResponse.json({ error: 'Invalid coordinates.' }, { status: 400 })

  const key = `${coords.lat.toFixed(2)},${coords.lng.toFixed(2)}`
  const cache = (globalForGeo.mothAreaCache ??= new Map<string, string>())
  const cached = cache.get(key)
  if (cached) {
    return NextResponse.json({ label: cached, lat: coords.lat, lng: coords.lng, resolved: true })
  }

  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      zoom: '14',
      addressdetails: '1',
      lat: coords.lat.toFixed(2),
      lon: coords.lng.toFixed(2),
    })
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
      headers: {
        'User-Agent': 'Moth/1.0 (neighborhood-level area lookup)',
        'Accept-Language': 'en',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(6500),
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`Reverse geocoder returned ${response.status}`)
    const payload = await response.json()
    const label = deriveAreaLabel(payload)
    if (!label) throw new Error('No area label in response')

    cache.set(key, label)
    if (cache.size > 400) {
      const oldestKey = cache.keys().next().value
      if (oldestKey) cache.delete(oldestKey)
    }
    return NextResponse.json({ label, lat: coords.lat, lng: coords.lng, resolved: true })
  } catch {
    return NextResponse.json({ label: null, lat: coords.lat, lng: coords.lng, resolved: false })
  }
}
