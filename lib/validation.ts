import {
  AVATAR_KEYS,
  CHICAGO_DEFAULT,
  INTENT_KEYS,
  PROMPT_KEYS,
  type AvatarKey,
  type IntentKey,
  type PromptKey,
} from './constants'
import { coarsenCoords, isValidCoords, type CoarseCoords } from './geo'

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g

export function normalizeText(
  value: unknown,
  maxLength: number,
  options: { minLength?: number; multiline?: boolean } = {}
): string | null {
  if (typeof value !== 'string') return null
  const minLength = options.minLength ?? 0
  let cleaned = value.replace(CONTROL_CHARACTERS, '').trim()
  if (!options.multiline) {
    cleaned = cleaned.replace(/\s+/g, ' ')
  } else {
    cleaned = cleaned.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n')
  }
  if (cleaned.length < minLength || cleaned.length > maxLength) return null
  return cleaned
}

export function normalizeAlias(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const cleaned = value.replace(/\s+/g, ' ').trim()
  if (cleaned.length < 2 || cleaned.length > 24) return null
  if (!/^[A-Za-z0-9][A-Za-z0-9 _.\-]*$/.test(cleaned)) return null
  if (!/[A-Za-z]/.test(cleaned)) return null
  return cleaned
}

export function parseAvatar(value: unknown): AvatarKey | null {
  return typeof value === 'string' && (AVATAR_KEYS as string[]).includes(value)
    ? (value as AvatarKey)
    : null
}

export function parsePromptKey(value: unknown): PromptKey | null {
  return typeof value === 'string' && (PROMPT_KEYS as string[]).includes(value)
    ? (value as PromptKey)
    : null
}

export function parseIntents(value: unknown): IntentKey[] | null {
  if (!Array.isArray(value)) return null
  const unique = Array.from(
    new Set(value.filter((item): item is IntentKey => typeof item === 'string' && (INTENT_KEYS as string[]).includes(item)))
  )
  if (unique.length === 0 || unique.length > INTENT_KEYS.length) return null
  return unique
}

export function parseCoords(lat: unknown, lng: unknown): CoarseCoords | null {
  if (!isValidCoords(lat, lng)) return null
  return coarsenCoords(lat as number, lng as number)
}

export function fallbackCoords(): CoarseCoords {
  return coarsenCoords(CHICAGO_DEFAULT.lat, CHICAGO_DEFAULT.lng)
}

export function parseId(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number.parseInt(String(value ?? ''), 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export function normalizeReason(value: unknown): string | null {
  const allowed = ['harassment', 'fake', 'spam', 'safety', 'other']
  return typeof value === 'string' && allowed.includes(value) ? value : null
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 44) || 'circle'
  )
}
