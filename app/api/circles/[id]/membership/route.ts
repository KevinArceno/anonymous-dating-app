import { NextResponse } from 'next/server'
import { and, eq, sql } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import { db } from '@/lib/db'
import { circleMembers, circles } from '@/lib/db/schema'
import { getProfileByUserId } from '@/lib/profile'
import { parseId } from '@/lib/validation'

type RouteContext = { params: Promise<{ id: string }> }

async function memberCount(circleId: number) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(circleMembers)
    .where(eq(circleMembers.circleId, circleId))
  return row?.count ?? 0
}

export async function POST(_request: Request, context: RouteContext) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  const profile = await getProfileByUserId(user.id)
  if (!profile) {
    return NextResponse.json(
      { error: 'Finish setting up your profile first.', code: 'no_profile' },
      { status: 409 }
    )
  }

  const id = parseId((await context.params).id)
  if (!id) return NextResponse.json({ error: 'Circle not found.' }, { status: 404 })

  const [circle] = await db.select().from(circles).where(eq(circles.id, id)).limit(1)
  if (!circle) return NextResponse.json({ error: 'Circle not found.' }, { status: 404 })

  await db
    .insert(circleMembers)
    .values({ circleId: id, userId: user.id })
    .onConflictDoNothing()

  return NextResponse.json({ joined: true, memberCount: await memberCount(id) })
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  const id = parseId((await context.params).id)
  if (!id) return NextResponse.json({ error: 'Circle not found.' }, { status: 404 })

  const [circle] = await db.select().from(circles).where(eq(circles.id, id)).limit(1)
  if (!circle) return NextResponse.json({ error: 'Circle not found.' }, { status: 404 })

  if (circle.hostId === user.id) {
    return NextResponse.json(
      { error: 'Hosts stay in their own circle. Hand it off or keep it going.' },
      { status: 400 }
    )
  }

  await db
    .delete(circleMembers)
    .where(and(eq(circleMembers.circleId, id), eq(circleMembers.userId, user.id)))

  return NextResponse.json({ joined: false, memberCount: await memberCount(id) })
}
