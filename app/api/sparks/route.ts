import { NextResponse } from 'next/server'
import { and, eq, gte, or, sql } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import { db } from '@/lib/db'
import { blocks, conversations, messages, profiles, sparks } from '@/lib/db/schema'
import { getProfileByUserId } from '@/lib/profile'
import { normalizeText } from '@/lib/validation'

function errorResponse(error: string, status: number, code?: string) {
  return NextResponse.json({ error, ...(code ? { code } : {}) }, { status })
}

async function isBlockedEitherWay(a: string, b: string) {
  const [row] = await db
    .select({ id: blocks.id })
    .from(blocks)
    .where(
      or(
        and(eq(blocks.blockerId, a), eq(blocks.blockedId, b)),
        and(eq(blocks.blockerId, b), eq(blocks.blockedId, a))
      )
    )
    .limit(1)
  return Boolean(row)
}

export async function POST(request: Request) {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)

  const sender = await getProfileByUserId(user.id)
  if (!sender) return errorResponse('Finish setting up your profile first.', 409, 'no_profile')

  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const targetUserId = typeof data?.targetUserId === 'string' ? data.targetUserId : ''
  if (!targetUserId || targetUserId === user.id) {
    return errorResponse('Choose someone to send a spark to.', 400)
  }

  let note: string | null = null
  if (data?.note !== undefined && data?.note !== null && String(data.note).trim() !== '') {
    const parsed = normalizeText(data.note, 140, { minLength: 1 })
    if (!parsed) return errorResponse('Your note should be under 140 characters.', 400)
    note = parsed
  }

  const [target] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, targetUserId))
    .limit(1)
  if (!target) return errorResponse('That profile is no longer here.', 404)
  if (target.isPreview) {
    return errorResponse('Meet real people through a circle — that is where sparks begin.', 400)
  }
  if (target.userId === user.id) return errorResponse('You cannot spark yourself.', 400)

  if (await isBlockedEitherWay(user.id, targetUserId)) {
    return errorResponse('This profile is not available.', 403)
  }

  const [recent] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(sparks)
    .where(
      and(eq(sparks.fromUserId, user.id), gte(sparks.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)))
    )
  if ((recent?.count ?? 0) >= 40) {
    return errorResponse('You have sent a lot of sparks today. Rest a little and try again tomorrow.', 429)
  }

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(sparks)
      .where(and(eq(sparks.fromUserId, user.id), eq(sparks.toUserId, targetUserId)))
      .limit(1)
    const [reverse] = await tx
      .select()
      .from(sparks)
      .where(and(eq(sparks.fromUserId, targetUserId), eq(sparks.toUserId, user.id)))
      .limit(1)

    if (!reverse) {
      if (!existing) {
        await tx
          .insert(sparks)
          .values({ fromUserId: user.id, toUserId: targetUserId, note })
          .onConflictDoNothing()
      }
      return { status: 'pending' as const, conversationId: null }
    }

    if (!existing) {
      await tx
        .insert(sparks)
        .values({ fromUserId: user.id, toUserId: targetUserId, note })
        .onConflictDoNothing()
    }

    const [userAId, userBId] = [user.id, targetUserId].sort()
    let conversation = (
      await tx
        .select()
        .from(conversations)
        .where(and(eq(conversations.userAId, userAId), eq(conversations.userBId, userBId)))
        .limit(1)
    )[0]
    let isNew = false

    if (!conversation) {
      const inserted = await tx
        .insert(conversations)
        .values({ userAId, userBId, lastMessageAt: new Date() })
        .onConflictDoNothing()
        .returning()
      if (inserted.length > 0) {
        conversation = inserted[0]
        isNew = true
      } else {
        conversation = (
          await tx
            .select()
            .from(conversations)
            .where(and(eq(conversations.userAId, userAId), eq(conversations.userBId, userBId)))
            .limit(1)
        )[0]
      }
    }

    if (isNew && conversation) {
      const paired = await tx
        .select()
        .from(sparks)
        .where(
          or(
            and(eq(sparks.fromUserId, user.id), eq(sparks.toUserId, targetUserId)),
            and(eq(sparks.fromUserId, targetUserId), eq(sparks.toUserId, user.id))
          )
        )
      const ordered = [...paired].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      const withNotes = ordered.filter((spark) => spark.note && spark.note.trim().length > 0)
      for (const spark of withNotes) {
        await tx.insert(messages).values({
          conversationId: conversation.id,
          senderId: spark.fromUserId,
          body: spark.note as string,
          createdAt: spark.createdAt,
        })
      }
      const lastMessageAt =
        withNotes.length > 0 ? withNotes[withNotes.length - 1].createdAt : new Date()
      await tx
        .update(conversations)
        .set({ lastMessageAt })
        .where(eq(conversations.id, conversation.id))
    }

    return { status: 'matched' as const, conversationId: conversation?.id ?? null }
  })

  return NextResponse.json(result)
}

export async function DELETE(request: Request) {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)

  const { searchParams } = new URL(request.url)
  const targetUserId = searchParams.get('targetUserId') ?? ''
  if (!targetUserId) return errorResponse('Choose a spark to withdraw.', 400)

  const [userAId, userBId] = [user.id, targetUserId].sort()
  const [conversation] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.userAId, userAId), eq(conversations.userBId, userBId)))
    .limit(1)
  if (conversation) {
    return errorResponse('You already matched — open your chat instead.', 400)
  }

  await db
    .delete(sparks)
    .where(and(eq(sparks.fromUserId, user.id), eq(sparks.toUserId, targetUserId)))

  return NextResponse.json({ ok: true })
}
