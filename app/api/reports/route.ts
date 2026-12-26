import { NextResponse } from 'next/server'
import { and, eq, gte, sql } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import { db } from '@/lib/db'
import { profiles, reports } from '@/lib/db/schema'
import { normalizeReason, normalizeText } from '@/lib/validation'

export async function POST(request: Request) {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const targetUserId = typeof data?.targetUserId === 'string' ? data.targetUserId : ''
  const reason = normalizeReason(data?.reason)
  if (!targetUserId || targetUserId === user.id) {
    return NextResponse.json({ error: 'Choose someone to report.' }, { status: 400 })
  }
  if (!reason) return NextResponse.json({ error: 'Choose a reason for the report.' }, { status: 400 })

  let details: string | null = null
  if (data?.details !== undefined && data?.details !== null && String(data.details).trim() !== '') {
    const parsed = normalizeText(data.details, 600, { minLength: 1, multiline: true })
    if (!parsed) return NextResponse.json({ error: 'Keep details under 600 characters.' }, { status: 400 })
    details = parsed
  }

  const [target] = await db
    .select({ userId: profiles.userId })
    .from(profiles)
    .where(eq(profiles.userId, targetUserId))
    .limit(1)
  if (!target) return NextResponse.json({ error: 'That profile is no longer here.' }, { status: 404 })

  const [recent] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reports)
    .where(
      and(eq(reports.reporterId, user.id), gte(reports.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)))
    )
  if ((recent?.count ?? 0) >= 20) {
    return NextResponse.json({ error: 'You have already sent us several reports today.' }, { status: 429 })
  }

  await db.insert(reports).values({ reporterId: user.id, targetUserId, reason, details })
  return NextResponse.json({ ok: true })
}
