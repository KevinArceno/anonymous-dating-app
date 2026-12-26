export const PRIVACY_GRID_DEGREES = 0.01
const EARTH_RADIUS_KM = 6371

export type CoarseCoords = { lat: number; lng: number }

export function isValidCoords(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  )
}

/**
 * Snaps a coordinate to a ~1 km grid. This runs in the browser before a
 * position is ever sent to the server, and again on the server as a safeguard.
 */
export function coarsenCoords(lat: number, lng: number): CoarseCoords {
  const snap = (value: number) =>
    Number((Math.round(value / PRIVACY_GRID_DEGREES) * PRIVACY_GRID_DEGREES).toFixed(2))
  return { lat: snap(lat), lng: snap(lng) }
}

export function haversineKm(a: CoarseCoords, b: CoarseCoords): number {
  const toRad = (value: number) => (value * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function distanceBand(km: number): string {
  if (km <= 2) return 'Within 2 km'
  if (km <= 5) return '2–5 km away'
  if (km <= 12) return '5–12 km away'
  return '12+ km away'
}

function hashSeed(seed: string, salt: string): number {
  let hash = 2166136261
  const input = `${seed}:${salt}`
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) % 10000) / 10000
}

/**
 * Places a public marker inside the same coarse cell, offset just enough that
 * two people in one neighborhood do not stack on one another.
 */
export function jitteredCoords(seed: string, coords: CoarseCoords): CoarseCoords {
  const latOffset = (hashSeed(seed, 'lat') - 0.5) * 0.006
  const lngOffset = (hashSeed(seed, 'lng') - 0.5) * 0.006
  return {
    lat: Number((coords.lat + latOffset).toFixed(5)),
    lng: Number((coords.lng + lngOffset).toFixed(5)),
  }
}

export function circlePolygon(
  center: CoarseCoords,
  radiusMeters: number,
  steps = 56
): {
  type: 'Feature'
  properties: Record<string, never>
  geometry: { type: 'Polygon'; coordinates: number[][][] }
} {
  const coordinates: number[][] = []
  const latDelta = radiusMeters / 111_320
  const lngDelta =
    radiusMeters / (111_320 * Math.max(0.2, Math.cos((center.lat * Math.PI) / 180)))
  for (let index = 0; index <= steps; index += 1) {
    const angle = (index / steps) * Math.PI * 2
    coordinates.push([
      Number((center.lng + lngDelta * Math.cos(angle)).toFixed(6)),
      Number((center.lat + latDelta * Math.sin(angle)).toFixed(6)),
    ])
  }
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [coordinates] },
  }
}

export function relativeTime(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input
  const seconds = Math.max(1, Math.floor((Date.now() - date.getTime()) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function clockTime(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}
