export const APP_NAME = 'Moth'
export const APP_TAGLINE = 'Drawn closer, without giving yourself away.'

export const AVATARS = [
  {
    key: 'lantern',
    label: 'The Lamplighter',
    src: '/images/avatars/lantern.webp',
    note: 'Warm, steady, a little old-fashioned.',
  },
  {
    key: 'moth',
    label: 'The Moth',
    src: '/images/avatars/moth.webp',
    note: 'Drawn to quiet lights and late talks.',
  },
  {
    key: 'moon',
    label: 'Paper Moon',
    src: '/images/avatars/moon.webp',
    note: 'Soft-spoken, romantic, keeps a notebook.',
  },
  {
    key: 'fern',
    label: 'The Fern',
    src: '/images/avatars/fern.webp',
    note: 'Grows slowly. Makes a home anywhere.',
  },
  {
    key: 'star',
    label: 'North Star',
    src: '/images/avatars/star.webp',
    note: 'Curious, directional, always up too late.',
  },
  {
    key: 'tide',
    label: 'Low Tide',
    src: '/images/avatars/tide.webp',
    note: 'Easygoing, reflective, here for the long walk.',
  },
] as const

export type AvatarKey = (typeof AVATARS)[number]['key']
export const AVATAR_KEYS = AVATARS.map((avatar) => avatar.key) as AvatarKey[]

export function getAvatar(key: string | null | undefined) {
  return AVATARS.find((avatar) => avatar.key === key) ?? AVATARS[0]
}

export const INTENTS = [
  {
    key: 'dating',
    label: 'Something romantic',
    short: 'Open to romance',
    description: 'A slow burn, a silly crush, or something real.',
  },
  {
    key: 'friends',
    label: 'New friends',
    short: 'Here for friends',
    description: 'People to call on a Tuesday, not just a Friday.',
  },
  {
    key: 'community',
    label: 'My people',
    short: 'Finding community',
    description: 'A circle that feels like your corner of the city.',
  },
] as const

export type IntentKey = (typeof INTENTS)[number]['key']
export const INTENT_KEYS = INTENTS.map((intent) => intent.key) as IntentKey[]

export function getIntent(key: string) {
  return INTENTS.find((intent) => intent.key === key)
}

export const PROMPTS = [
  {
    key: 'way',
    label: 'The way to my heart is',
    placeholder: 'a long dinner, one record on repeat, and nowhere else to be.',
  },
  {
    key: 'small',
    label: 'A small thing that undoes me',
    placeholder: 'the first cold night that smells like someone else’s fireplace.',
  },
  {
    key: 'sunday',
    label: 'My perfect Sunday',
    placeholder: 'market flowers, a long walk, and a film nobody else has heard of.',
  },
] as const

export type PromptKey = (typeof PROMPTS)[number]['key']
export const PROMPT_KEYS = PROMPTS.map((prompt) => prompt.key) as PromptKey[]

export function getPrompt(key: string | null | undefined) {
  return PROMPTS.find((prompt) => prompt.key === key) ?? PROMPTS[0]
}

export const CIRCLE_VIBES = [
  {
    key: 'outdoors',
    label: 'Outdoors',
    interest: 'Outdoors',
    cover: '/images/circles/golden-hour.webp',
    accent: 'amber',
  },
  {
    key: 'film',
    label: 'Film',
    interest: 'Film',
    cover: '/images/circles/night-owls.webp',
    accent: 'dusk',
  },
  {
    key: 'cafes',
    label: 'Cafés',
    interest: 'Food & cafés',
    cover: '/images/circles/slow-mornings.webp',
    accent: 'sage',
  },
  {
    key: 'writing',
    label: 'Writing',
    interest: 'Writing',
    cover: '/images/circles/poetry-circle.webp',
    accent: 'sage',
  },
  {
    key: 'music',
    label: 'Music',
    interest: 'Music',
    cover: '/images/circles/vinyl-rain.webp',
    accent: 'dusk',
  },
  {
    key: 'cooking',
    label: 'Cooking',
    interest: 'Cooking',
    cover: '/images/circles/kitchen-table.webp',
    accent: 'amber',
  },
] as const

export type VibeKey = (typeof CIRCLE_VIBES)[number]['key']

export function getVibe(key: string | null | undefined) {
  return CIRCLE_VIBES.find((vibe) => vibe.key === key) ?? CIRCLE_VIBES[2]
}

export const ACCENT_CLASSES: Record<string, { text: string; bg: string; border: string; dot: string }> = {
  amber: {
    text: 'text-primary',
    bg: 'bg-primary/15',
    border: 'border-primary/30',
    dot: 'bg-primary',
  },
  sage: {
    text: 'text-sage',
    bg: 'bg-sage/15',
    border: 'border-sage/30',
    dot: 'bg-sage',
  },
  dusk: {
    text: 'text-dusk',
    bg: 'bg-dusk/15',
    border: 'border-dusk/30',
    dot: 'bg-dusk',
  },
}

export function getAccent(accent: string | null | undefined) {
  return ACCENT_CLASSES[accent ?? 'amber'] ?? ACCENT_CLASSES.amber
}

export const CHICAGO_DEFAULT = {
  lat: 41.9,
  lng: -87.68,
  label: 'Chicago',
} as const

export const MAP_CENTER: [number, number] = [-87.68, 41.9]
export const MAP_RADIUS_KM = 60
export const PRIVACY_BLUR_METERS = 1000
export const MAX_MAP_PEOPLE = 60
export const REPORT_REASONS = [
  { key: 'harassment', label: 'Harassment or hate' },
  { key: 'fake', label: 'Fake or misleading profile' },
  { key: 'spam', label: 'Spam or solicitation' },
  { key: 'safety', label: 'Made me feel unsafe' },
  { key: 'other', label: 'Something else' },
] as const

export type ReportReason = (typeof REPORT_REASONS)[number]['key']
export const REPORT_REASON_KEYS = REPORT_REASONS.map((reason) => reason.key) as ReportReason[]
