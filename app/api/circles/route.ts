import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { eq, or, sql } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import { CIRCLE_VIBES } from '@/lib/constants'
import { db } from '@/lib/db'
import { blocks, circleMembers, circles, profiles } from '@/lib/db/schema'
import { getProfileByUserId } from '@/lib/profile'
import type { CircleSummary, MiniProfile } from '@/lib/types'
import { normalizeText, slugify } from '@/lib/validation'

function errorResponse(error: string, status: number, code?: string) {
  return NextResponse.json({ error, ...(code ? { code } : {}) }, { status })
}

async function loadCircleSummaries(viewerId: string): Promise<CircleSummary[]> {
  const [circleRows, memberRows, profileRows, blockRows] = await Promise.all([
    db.select().from(circles).orderBy(circles.id),
    db.select().from(circleMembers),
    db
      .select({
        userId: profiles.userId,
        alias: profiles.alias,
        avatar: profiles.avatar,
        areaLabel: profiles.areaLabel,
        isPreview: profiles.isPreview,
      })
      .from(profiles)
      .limit(1000),
    db
      .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
      .from(blocks)
      .where(or(eq(blocks.blockerId, viewerId), eq(blocks.blockedId, viewerId))),
  ])
  const blocked = new Set(
    blockRows.map((row) => (row.blockerId === viewerId ? row.blockedId : row.blockerId))
  )

  const profileMap = new Map(profileRows.map((profile) => [profile.userId, profile as MiniProfile]))
  const membersByCircle = new Map<number, MiniProfile[]>()
  for (const member of memberRows) {
    const mini = profileMap.get(member.userId)
    if (!mini) continue
    const list = membersByCircle.get(member.circleId) ?? []
    list.push(mini)
    membersByCircle.set(member.circleId, list)
  }

  return circleRows.map((circle) => {
    const rawMembers = membersByCircle.get(circle.id) ?? []
    const visibleMembers = rawMembers.filter((member) => !blocked.has(member.userId))
    const sortedMembers = [...visibleMembers].sort((a, b) => {
      if (a.userId === circle.hostId) return -1
      if (b.userId === circle.hostId) return 1
      return a.alias.localeCompare(b.alias)
    })
    const hostProfile = profileMap.get(circle.hostId) ?? null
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
      memberCount: rawMembers.length,
      members: sortedMembers.slice(0, 12),
      host: hostProfile && blocked.has(hostProfile.userId) ? null : hostProfile,
      isMember: rawMembers.some((member) => member.userId === viewerId),
      isHost: circle.hostId === viewerId,
      createdAt: circle.createdAt.toISOString(),
    }
  })
}

export async function GET() {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)
  const list = await loadCircleSummaries(user.id)
  return NextResponse.json({ circles: list })
}

export async function POST(request: Request) {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)

  const profile = await getProfileByUserId(user.id)
  if (!profile || profile.lat === null || profile.lng === null) {
    return errorResponse('Set your approximate area before starting a circle.', 409, 'no_profile')
  }

  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!data || typeof data !== 'object') return errorResponse('Invalid request.', 400)

  const name = normalizeText(data.name, 50, { minLength: 3 })
  if (!name) return errorResponse('Give your circle a name between 3 and 50 characters.', 400)
  const tagline = normalizeText(data.tagline, 120, { minLength: 8 })
  if (!tagline) return errorResponse('Describe the circle in 8–120 characters.', 400)
  const meetingInfo = normalizeText(data.meetingInfo, 120, { minLength: 4 })
  if (!meetingInfo) return errorResponse('Say when or where you might meet.', 400)
  let description = tagline
  if (data.description !== undefined && String(data.description).trim() !== '') {
    const parsedDescription = normalizeText(data.description, 600, { minLength: 10, multiline: true })
    if (!parsedDescription) {
      return errorResponse('The longer description should be 10–600 characters.', 400)
    }
    description = parsedDescription
  }

  const vibe = CIRCLE_VIBES.find((item) => item.key === data.vibe) ?? CIRCLE_VIBES[2]

  const [hosted] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(circles)
    .where(eq(circles.hostId, user.id))
  if ((hosted?.count ?? 0) >= 6) {
    return errorResponse('You are already hosting quite a few circles. Try joining one first.', 429)
  }

  const slug = `${slugify(name)}-${randomBytes(3).toString('hex')}`

  const created = await db.transaction(async (tx) => {
    const [circle] = await tx
      .insert(circles)
      .values({
        slug,
        name,
        tagline,
        description,
        cover: vibe.cover,
        accent: vibe.accent,
        interest: vibe.interest,
        meetingInfo,
        areaLabel: profile.areaLabel || 'Chicago',
        lat: profile.lat as number,
        lng: profile.lng as number,
        hostId: user.id,
      })
      .returning()
    await tx.insert(circleMembers).values({ circleId: circle.id, userId: user.id })
    return circle
  })

  const summary: CircleSummary = {
    id: created.id,
    slug: created.slug,
    name: created.name,
    tagline: created.tagline,
    description: created.description,
    cover: created.cover,
    accent: created.accent,
    interest: created.interest,
    meetingInfo: created.meetingInfo,
    areaLabel: created.areaLabel,
    memberCount: 1,
    members: [
      {
        userId: profile.userId,
        alias: profile.alias,
        avatar: profile.avatar,
        areaLabel: profile.areaLabel,
        isPreview: profile.isPreview,
      },
    ],
    host: {
      userId: profile.userId,
      alias: profile.alias,
      avatar: profile.avatar,
      areaLabel: profile.areaLabel,
      isPreview: profile.isPreview,
    },
    isMember: true,
    isHost: true,
    createdAt: created.createdAt.toISOString(),
  }

  return NextResponse.json({ circle: summary }, { status: 201 })
}
