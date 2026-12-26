import { NextResponse } from 'next/server'
import { and, eq, ne } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import { db } from '@/lib/db'
import { profiles } from '@/lib/db/schema'
import { getProfileByUserId, publicSelf } from '@/lib/profile'
import {
  normalizeAlias,
  normalizeText,
  parseAvatar,
  parseCoords,
  parseIntents,
  parsePromptKey,
} from '@/lib/validation'

function errorResponse(error: string, status: number, code?: string) {
  return NextResponse.json({ error, ...(code ? { code } : {}) }, { status })
}

export async function GET() {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)

  const profile = await getProfileByUserId(user.id)
  return NextResponse.json({ profile: profile ? publicSelf(profile) : null })
}

export async function PUT(request: Request) {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)

  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!data || typeof data !== 'object') return errorResponse('Invalid request.', 400)

  const alias = normalizeAlias(data.alias)
  if (!alias) {
    return errorResponse('Use 2–24 letters, numbers, spaces, dots or dashes for your alias.', 400)
  }
  const avatar = parseAvatar(data.avatar ?? 'lantern')
  if (!avatar) return errorResponse('Choose one of the available masks.', 400)
  const bio = normalizeText(data.bio ?? '', 200, { multiline: true })
  if (bio === null) return errorResponse('Your bio should be under 200 characters.', 400)
  const promptKey = parsePromptKey(data.promptKey)
  if (!promptKey) return errorResponse('Choose a prompt to answer.', 400)
  const promptAnswer = normalizeText(data.promptAnswer, 180, { minLength: 6 })
  if (!promptAnswer) return errorResponse('Write a short answer between 6 and 180 characters.', 400)
  const intents = parseIntents(data.intents)
  if (!intents) return errorResponse('Choose at least one thing you are open to.', 400)
  const coords = parseCoords(data.lat, data.lng)
  if (!coords) return errorResponse('Choose an approximate area on the map.', 400)
  const areaLabel = normalizeText(data.areaLabel, 60, { minLength: 1 }) ?? 'Your area'

  const existing = await getProfileByUserId(user.id)
  if (!existing && data.ageConfirmed !== true) {
    return errorResponse('Please confirm you are 18 or older.', 400)
  }

  const aliasLower = alias.toLowerCase()
  const [conflict] = await db
    .select({ userId: profiles.userId })
    .from(profiles)
    .where(and(eq(profiles.aliasLower, aliasLower), ne(profiles.userId, user.id)))
    .limit(1)
  if (conflict) {
    return errorResponse('That alias is already taken. Try another.', 409, 'alias_taken')
  }

  const now = new Date()
  const values = {
    userId: user.id,
    alias,
    aliasLower,
    avatar,
    bio,
    promptKey,
    promptAnswer,
    intents,
    lat: coords.lat,
    lng: coords.lng,
    areaLabel,
    isVisible: existing?.isVisible ?? true,
    ageConfirmedAt: existing?.ageConfirmedAt ?? now,
    lastActiveAt: now,
    updatedAt: now,
  }

  let saved
  if (existing) {
    ;[saved] = await db
      .update(profiles)
      .set(values)
      .where(eq(profiles.userId, user.id))
      .returning()
  } else {
    ;[saved] = await db.insert(profiles).values(values).returning()
  }

  return NextResponse.json({ profile: publicSelf(saved) })
}

export async function PATCH(request: Request) {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)

  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!data || typeof data !== 'object') return errorResponse('Invalid request.', 400)

  const existing = await getProfileByUserId(user.id)
  if (!existing) return errorResponse('Finish setting up your profile first.', 404, 'no_profile')

  const updates: Record<string, unknown> = {}

  if (data.alias !== undefined) {
    const alias = normalizeAlias(data.alias)
    if (!alias) {
      return errorResponse('Use 2–24 letters, numbers, spaces, dots or dashes for your alias.', 400)
    }
    const aliasLower = alias.toLowerCase()
    const [conflict] = await db
      .select({ userId: profiles.userId })
      .from(profiles)
      .where(and(eq(profiles.aliasLower, aliasLower), ne(profiles.userId, user.id)))
      .limit(1)
    if (conflict) return errorResponse('That alias is already taken. Try another.', 409, 'alias_taken')
    updates.alias = alias
    updates.aliasLower = aliasLower
  }

  if (data.avatar !== undefined) {
    const avatar = parseAvatar(data.avatar)
    if (!avatar) return errorResponse('Choose one of the available masks.', 400)
    updates.avatar = avatar
  }

  if (data.bio !== undefined) {
    const bio = normalizeText(data.bio, 200, { multiline: true })
    if (bio === null) return errorResponse('Your bio should be under 200 characters.', 400)
    updates.bio = bio
  }

  if (data.promptKey !== undefined || data.promptAnswer !== undefined) {
    const promptKey = parsePromptKey(data.promptKey ?? existing.promptKey)
    const promptAnswer = normalizeText(data.promptAnswer ?? existing.promptAnswer, 180, {
      minLength: 6,
    })
    if (!promptKey || !promptAnswer) {
      return errorResponse('Write a short answer between 6 and 180 characters.', 400)
    }
    updates.promptKey = promptKey
    updates.promptAnswer = promptAnswer
  }

  if (data.intents !== undefined) {
    const intents = parseIntents(data.intents)
    if (!intents) return errorResponse('Choose at least one thing you are open to.', 400)
    updates.intents = intents
  }

  if (data.lat !== undefined || data.lng !== undefined) {
    const coords = parseCoords(data.lat, data.lng)
    if (!coords) return errorResponse('Choose an approximate area on the map.', 400)
    let areaLabel = existing.areaLabel
    if (data.areaLabel !== undefined) {
      const parsedLabel = normalizeText(data.areaLabel, 60, { minLength: 1 })
      if (!parsedLabel) return errorResponse('That area name is too long.', 400)
      areaLabel = parsedLabel
    }
    updates.lat = coords.lat
    updates.lng = coords.lng
    updates.areaLabel = areaLabel || 'Your area'
  }

  if (data.isVisible !== undefined) {
    if (typeof data.isVisible !== 'boolean') return errorResponse('Invalid visibility value.', 400)
    updates.isVisible = data.isVisible
  }

  if (Object.keys(updates).length === 0) {
    return errorResponse('Nothing to update.', 400)
  }

  const now = new Date()
  const [saved] = await db
    .update(profiles)
    .set({ ...updates, lastActiveAt: now, updatedAt: now })
    .where(eq(profiles.userId, user.id))
    .returning()

  return NextResponse.json({ profile: publicSelf(saved) })
}
