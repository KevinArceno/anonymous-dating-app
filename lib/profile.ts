import { eq } from 'drizzle-orm'
import { db } from './db'
import { profiles, type Profile } from './db/schema'

export async function getProfileByUserId(userId: string): Promise<Profile | null> {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1)
  return profile ?? null
}

export function publicSelf(profile: Profile) {
  return {
    userId: profile.userId,
    alias: profile.alias,
    avatar: profile.avatar,
    bio: profile.bio,
    promptKey: profile.promptKey,
    promptAnswer: profile.promptAnswer,
    intents: profile.intents,
    lat: profile.lat,
    lng: profile.lng,
    areaLabel: profile.areaLabel,
    isVisible: profile.isVisible,
    isPreview: profile.isPreview,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  }
}

export type SelfProfile = ReturnType<typeof publicSelf>

export function publicSelfClient(profile: Profile) {
  const base = publicSelf(profile)
  return {
    ...base,
    createdAt: base.createdAt.toISOString(),
    updatedAt: base.updatedAt.toISOString(),
  }
}

export type SelfProfileClient = ReturnType<typeof publicSelfClient>
