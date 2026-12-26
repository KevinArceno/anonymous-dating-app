import { NextResponse } from 'next/server'
import { eq, or } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import { db } from '@/lib/db'
import { blocks, circleMembers, circles, conversations, profiles, sparks } from '@/lib/db/schema'
import { MAX_MAP_PEOPLE, MAP_RADIUS_KM } from '@/lib/constants'
import { distanceBand, haversineKm, jitteredCoords } from '@/lib/geo'
import type { IntentKey, PromptKey } from '@/lib/constants'
import type { MapCircle, MapPerson, MapResponse, MiniProfile } from '@/lib/types'

function pairKey(a: string, b: string) {
  return [a, b].sort().join(':')
}

export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  const [viewer] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .limit(1)
  if (!viewer || viewer.lat === null || viewer.lng === null) {
    return NextResponse.json(
      { error: 'Finish setting up your profile first.', code: 'no_profile' },
      { status: 409 }
    )
  }

  const viewerCoords = { lat: viewer.lat, lng: viewer.lng }

  const [blockRows, allProfiles, circleRows, memberRows, sparkRows, convoRows] = await Promise.all([
    db
      .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
      .from(blocks)
      .where(or(eq(blocks.blockerId, user.id), eq(blocks.blockedId, user.id))),
    db.select().from(profiles).limit(1000),
    db.select().from(circles).orderBy(circles.id),
    db.select().from(circleMembers),
    db.select().from(sparks).where(or(eq(sparks.fromUserId, user.id), eq(sparks.toUserId, user.id))),
    db
      .select()
      .from(conversations)
      .where(or(eq(conversations.userAId, user.id), eq(conversations.userBId, user.id))),
  ])

  const blocked = new Set<string>()
  for (const row of blockRows) {
    blocked.add(row.blockerId === user.id ? row.blockedId : row.blockerId)
  }

  const profileMap = new Map(allProfiles.map((profile) => [profile.userId, profile]))
  const profileMini = (userId: string): MiniProfile | null => {
    const profile = profileMap.get(userId)
    if (!profile) return null
    return {
      userId: profile.userId,
      alias: profile.alias,
      avatar: profile.avatar,
      areaLabel: profile.areaLabel,
      isPreview: profile.isPreview,
    }
  }

  const viewerCircleIds = new Set(
    memberRows.filter((member) => member.userId === user.id).map((member) => member.circleId)
  )
  const circleNameById = new Map(circleRows.map((circle) => [circle.id, circle.name]))
  const sharedByUser = new Map<string, string[]>()
  for (const member of memberRows) {
    if (member.userId === user.id || !viewerCircleIds.has(member.circleId)) continue
    const name = circleNameById.get(member.circleId)
    if (!name) continue
    const existing = sharedByUser.get(member.userId) ?? []
    existing.push(name)
    sharedByUser.set(member.userId, existing)
  }

  const outgoing = new Set(sparkRows.filter((spark) => spark.fromUserId === user.id).map((spark) => spark.toUserId))
  const incoming = new Set(sparkRows.filter((spark) => spark.toUserId === user.id).map((spark) => spark.fromUserId))
  const convoByPair = new Map<string, number>()
  for (const convo of convoRows) {
    convoByPair.set(pairKey(convo.userAId, convo.userBId), convo.id)
  }

  const people: MapPerson[] = allProfiles
    .filter(
      (profile) =>
        profile.userId !== user.id &&
        !blocked.has(profile.userId) &&
        profile.isVisible &&
        profile.lat !== null &&
        profile.lng !== null
    )
    .map((profile) => {
      const distanceKm = haversineKm(viewerCoords, { lat: profile.lat as number, lng: profile.lng as number })
      return { profile, distanceKm }
    })
    .filter(({ distanceKm }) => distanceKm <= MAP_RADIUS_KM)
    .sort((a, b) => {
      if (a.profile.isPreview !== b.profile.isPreview) return a.profile.isPreview ? 1 : -1
      return a.distanceKm - b.distanceKm
    })
    .slice(0, MAX_MAP_PEOPLE)
    .map(({ profile, distanceKm }) => {
      const mapPoint = jitteredCoords(profile.userId, {
        lat: profile.lat as number,
        lng: profile.lng as number,
      })
      const isMutual = outgoing.has(profile.userId) && incoming.has(profile.userId)
      const matchConversationId = isMutual
        ? convoByPair.get(pairKey(user.id, profile.userId)) ?? null
        : null
      return {
        userId: profile.userId,
        alias: profile.alias,
        avatar: profile.avatar,
        bio: profile.bio,
        promptKey: (profile.promptKey as PromptKey | null) ?? null,
        promptAnswer: profile.promptAnswer ?? '',
        intents: profile.intents as IntentKey[],
        areaLabel: profile.areaLabel,
        distanceKm: Number(distanceKm.toFixed(1)),
        distanceBand: distanceBand(distanceKm),
        mapLat: mapPoint.lat,
        mapLng: mapPoint.lng,
        isPreview: profile.isPreview,
        sparked: outgoing.has(profile.userId),
        matchConversationId,
        sharedCircles: sharedByUser.get(profile.userId) ?? [],
      }
    })

  const membersByCircle = new Map<number, MiniProfile[]>()
  for (const member of memberRows) {
    const mini = profileMini(member.userId)
    if (!mini) continue
    const list = membersByCircle.get(member.circleId) ?? []
    list.push(mini)
    membersByCircle.set(member.circleId, list)
  }

  const mapCircles: MapCircle[] = circleRows
    .map((circle) => {
      const distanceKm = haversineKm(viewerCoords, { lat: circle.lat, lng: circle.lng })
      return { circle, distanceKm }
    })
    .filter(({ distanceKm }) => distanceKm <= MAP_RADIUS_KM)
    .map(({ circle, distanceKm }) => {
      const members = (membersByCircle.get(circle.id) ?? []).filter(
        (member) => !blocked.has(member.userId)
      )
      const host = profileMini(circle.hostId)
      const mapPoint = jitteredCoords(`circle-${circle.id}`, { lat: circle.lat, lng: circle.lng })
      return {
        id: circle.id,
        slug: circle.slug,
        name: circle.name,
        tagline: circle.tagline,
        description: circle.description,
        cover: circle.cover,
        accent: circle.accent,
        interest: circle.interest,
        meetingInfo: circle.meetingInfo,
        areaLabel: circle.areaLabel,
        lat: circle.lat,
        lng: circle.lng,
        mapLat: mapPoint.lat,
        mapLng: mapPoint.lng,
        distanceKm: Number(distanceKm.toFixed(1)),
        memberCount: members.length,
        members: members.slice(0, 12),
        host: host && !blocked.has(host.userId) ? host : null,
        isMember: viewerCircleIds.has(circle.id),
        isHost: circle.hostId === user.id,
      }
    })

  const payload: MapResponse = {
    viewer: {
      lat: viewerCoords.lat,
      lng: viewerCoords.lng,
      areaLabel: viewer.areaLabel,
    },
    people,
    circles: mapCircles,
    realPeopleCount: people.filter((person) => !person.isPreview).length,
  }

  return NextResponse.json(payload)
}
