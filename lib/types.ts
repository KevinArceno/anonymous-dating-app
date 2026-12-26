import type { AvatarKey, IntentKey, PromptKey } from './constants'

export type MiniProfile = {
  userId: string
  alias: string
  avatar: string
  areaLabel?: string
  isPreview?: boolean
}

export type MapPerson = {
  userId: string
  alias: string
  avatar: string
  bio: string
  promptKey: PromptKey | null
  promptAnswer: string
  intents: IntentKey[]
  areaLabel: string
  distanceKm: number
  distanceBand: string
  mapLat: number
  mapLng: number
  isPreview: boolean
  sparked: boolean
  matchConversationId: number | null
  sharedCircles: string[]
}

export type MapCircle = {
  id: number
  slug: string
  name: string
  tagline: string
  description: string
  cover: string
  accent: string
  interest: string
  meetingInfo: string
  areaLabel: string
  lat: number
  lng: number
  mapLat: number
  mapLng: number
  distanceKm: number
  memberCount: number
  members: MiniProfile[]
  host: MiniProfile | null
  isMember: boolean
  isHost: boolean
}

export type MapResponse = {
  viewer: {
    lat: number
    lng: number
    areaLabel: string
  }
  people: MapPerson[]
  circles: MapCircle[]
  realPeopleCount: number
}

export type CircleSummary = {
  id: number
  slug: string
  name: string
  tagline: string
  description: string
  cover: string
  accent: string
  interest: string
  meetingInfo: string
  areaLabel: string
  memberCount: number
  members: MiniProfile[]
  host: MiniProfile | null
  isMember: boolean
  isHost: boolean
  createdAt: string
}

export type MatchSummary = {
  id: number
  partner: MiniProfile & { bio: string; promptKey: PromptKey | null; promptAnswer: string; intents: IntentKey[] }
  lastMessage: { body: string; createdAt: string; fromMe: boolean } | null
  unreadCount: number
  lastMessageAt: string | null
  createdAt: string
}

export type PendingSpark = {
  userId: string
  alias: string
  avatar: string
  areaLabel: string
  note: string | null
  createdAt: string
}

export type ConversationsResponse = {
  matches: MatchSummary[]
  pending: PendingSpark[]
}

export type ChatMessage = {
  id: number
  senderId: string
  body: string
  createdAt: string
}

export type ConversationThread = {
  conversation: {
    id: number
    partner: MiniProfile & { bio: string; promptKey: PromptKey | null; promptAnswer: string; intents: IntentKey[] }
  }
  viewerId: string
  messages: ChatMessage[]
}

export type BlockedProfile = {
  userId: string
  alias: string
  avatar: string
  blockedAt: string
}

export type OnboardingAvatar = AvatarKey
