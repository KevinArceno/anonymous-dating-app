import { NextResponse } from 'next/server'
import { and, desc, eq, inArray, or } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import { db } from '@/lib/db'
import { blocks, profiles, sparks } from '@/lib/db/schema'
import type { BlockedProfile } from '@/lib/types'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  const rows = await db
    .select()
    .from(blocks)
    .where(eq(blocks.blockerId, user.id))
    .orderBy(desc(blocks.createdAt))
  if (rows.length === 0) return NextResponse.json({ blocked: [] })

  const profileRows = await db
    .select({ userId: profiles.userId, alias: profiles.alias, avatar: profiles.avatar })
    .from(profiles)
    .where(inArray(profiles.userId, rows.map((row) => row.blockedId)))
  const profileMap = new Map(profileRows.map((profile) => [profile.userId, profile]))

  const blocked: BlockedProfile[] = rows
    .map((row) => {
      const profile = profileMap.get(row.blockedId)
      if (!profile) return null
      return {
        userId: profile.userId,
        alias: profile.alias,
        avatar: profile.avatar,
        blockedAt: row.createdAt.toISOString(),
      }
    })
    .filter((item): item is BlockedProfile => item !== null)

  return NextResponse.json({ blocked })
}

export async function POST(request: Request) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const targetUserId = typeof data?.targetUserId === 'string' ? data.targetUserId : ''
  if (!targetUserId || targetUserId === user.id) {
    return NextResponse.json({ error: 'Choose someone to block.' }, { status: 400 })
  }

  const [target] = await db
    .select({ userId: profiles.userId })
    .from(profiles)
    .where(eq(profiles.userId, targetUserId))
    .limit(1)
  if (!target) return NextResponse.json({ error: 'That profile is no longer here.' }, { status: 404 })

  await db.transaction(async (tx) => {
    await tx
      .insert(blocks)
      .values({ blockerId: user.id, blockedId: targetUserId })
      .onConflictDoNothing()
    await tx
      .delete(sparks)
      .where(
        or(
          and(eq(sparks.fromUserId, user.id), eq(sparks.toUserId, targetUserId)),
          and(eq(sparks.fromUserId, targetUserId), eq(sparks.toUserId, user.id))
        )
      )
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  let targetUserId = new URL(request.url).searchParams.get('targetUserId') ?? ''
  if (!targetUserId) {
    const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
    targetUserId = typeof data?.targetUserId === 'string' ? data.targetUserId : ''
  }
  if (!targetUserId) {
    return NextResponse.json({ error: 'Choose someone to unblock.' }, { status: 400 })
  }

  await db
    .delete(blocks)
    .where(and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, targetUserId)))

  return NextResponse.json({ ok: true })
}
