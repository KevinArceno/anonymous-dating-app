import { NextResponse } from 'next/server'
import { and, desc, eq, gte, or, sql } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import type { IntentKey, PromptKey } from '@/lib/constants'
import { db } from '@/lib/db'
import { blocks, conversations, messages, profiles } from '@/lib/db/schema'
import type { ConversationThread } from '@/lib/types'
import { normalizeText, parseId } from '@/lib/validation'

type RouteContext = { params: Promise<{ id: string }> }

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

async function loadConversation(id: number, userId: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id))
    .limit(1)
  if (!conversation) return null
  if (conversation.userAId !== userId && conversation.userBId !== userId) return null
  return conversation
}

async function loadPartner(partnerId: string) {
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, partnerId)).limit(1)
  if (!profile) return null
  return {
    userId: profile.userId,
    alias: profile.alias,
    avatar: profile.avatar,
    areaLabel: profile.areaLabel,
    isPreview: profile.isPreview,
    bio: profile.bio,
    promptKey: (profile.promptKey as PromptKey | null) ?? null,
    promptAnswer: profile.promptAnswer ?? '',
    intents: profile.intents as IntentKey[],
  }
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)

  const id = parseId((await context.params).id)
  if (!id) return errorResponse('Conversation not found.', 404)

  const conversation = await loadConversation(id, user.id)
  if (!conversation) return errorResponse('Conversation not found.', 404)

  const partnerId = conversation.userAId === user.id ? conversation.userBId : conversation.userAId
  const partner = await loadPartner(partnerId)
  if (!partner) return errorResponse('Conversation not found.', 404)

  if (await isBlockedEitherWay(user.id, partnerId)) {
    return errorResponse('This conversation is closed.', 403, 'blocked')
  }

  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(120)
  const ordered = [...rows].reverse()

  const now = new Date()
  await db
    .update(conversations)
    .set(conversation.userAId === user.id ? { userALastReadAt: now } : { userBLastReadAt: now })
    .where(eq(conversations.id, id))

  const payload: ConversationThread = {
    conversation: { id: conversation.id, partner },
    viewerId: user.id,
    messages: ordered.map((message) => ({
      id: message.id,
      senderId: message.senderId,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
    })),
  }
  return NextResponse.json(payload)
}

export async function POST(request: Request, context: RouteContext) {
  const user = await getAuthUser()
  if (!user) return errorResponse('Please sign in to continue.', 401)

  const id = parseId((await context.params).id)
  if (!id) return errorResponse('Conversation not found.', 404)

  const conversation = await loadConversation(id, user.id)
  if (!conversation) return errorResponse('Conversation not found.', 404)

  const partnerId = conversation.userAId === user.id ? conversation.userBId : conversation.userAId
  if (await isBlockedEitherWay(user.id, partnerId)) {
    return errorResponse('This conversation is closed.', 403, 'blocked')
  }

  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const body = normalizeText(data?.body, 800, { minLength: 1, multiline: true })
  if (!body) return errorResponse('Write a message under 800 characters first.', 400)

  const [recent] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(messages)
    .where(
      and(eq(messages.senderId, user.id), gte(messages.createdAt, new Date(Date.now() - 60 * 1000)))
    )
  if ((recent?.count ?? 0) >= 20) {
    return errorResponse('You are typing faster than we can keep up. Give it a moment.', 429)
  }

  const now = new Date()
  const created = await db.transaction(async (tx) => {
    const [message] = await tx
      .insert(messages)
      .values({ conversationId: id, senderId: user.id, body })
      .returning()
    await tx
      .update(conversations)
      .set({
        lastMessageAt: message.createdAt,
        ...(conversation.userAId === user.id
          ? { userALastReadAt: message.createdAt }
          : { userBLastReadAt: message.createdAt }),
      })
      .where(eq(conversations.id, id))
    return message
  })

  return NextResponse.json({
    message: {
      id: created.id,
      senderId: created.senderId,
      body: created.body,
      createdAt: created.createdAt.toISOString(),
    },
    sentAt: now.toISOString(),
  })
}
