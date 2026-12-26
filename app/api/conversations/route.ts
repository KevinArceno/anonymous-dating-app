import { NextResponse } from 'next/server'
import { desc, eq, inArray, or } from 'drizzle-orm'
import { getAuthUser } from '@/lib/auth-server'
import type { IntentKey, PromptKey } from '@/lib/constants'
import { db } from '@/lib/db'
import { blocks, conversations, messages, profiles, sparks } from '@/lib/db/schema'
import type { ConversationsResponse, MatchSummary, PendingSpark } from '@/lib/types'

function pairKey(a: string, b: string) {
  return [a, b].sort().join(':')
}

function partnerPayload(profile: typeof profiles.$inferSelect) {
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

export async function GET() {
  const user = await getAuthUser()
  if (!user) return NextResponse.json({ error: 'Please sign in to continue.' }, { status: 401 })

  const convoRows = await db
    .select()
    .from(conversations)
    .where(or(eq(conversations.userAId, user.id), eq(conversations.userBId, user.id)))

  const blockRows = await db
    .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
    .from(blocks)
    .where(or(eq(blocks.blockerId, user.id), eq(blocks.blockedId, user.id)))
  const blocked = new Set(
    blockRows.map((row) => (row.blockerId === user.id ? row.blockedId : row.blockerId))
  )

  const convoIds = convoRows.map((convo) => convo.id)
  const messageRows = convoIds.length
    ? await db
        .select()
        .from(messages)
        .where(inArray(messages.conversationId, convoIds))
        .orderBy(messages.createdAt, messages.id)
        .limit(4000)
    : []

  const partnerIds = new Set<string>()
  for (const convo of convoRows) {
    partnerIds.add(convo.userAId === user.id ? convo.userBId : convo.userAId)
  }
  const outgoing = await db
    .select()
    .from(sparks)
    .where(eq(sparks.fromUserId, user.id))
    .orderBy(desc(sparks.createdAt))
    .limit(60)
  const existingPairs = new Set(convoRows.map((convo) => pairKey(convo.userAId, convo.userBId)))
  for (const spark of outgoing) {
    if (!existingPairs.has(pairKey(user.id, spark.toUserId)) && !blocked.has(spark.toUserId)) {
      partnerIds.add(spark.toUserId)
    }
  }

  const profileRows = partnerIds.size
    ? await db.select().from(profiles).where(inArray(profiles.userId, Array.from(partnerIds)))
    : []
  const profileMap = new Map(profileRows.map((profile) => [profile.userId, profile]))

  const messagesByConvo = new Map<number, typeof messageRows>()
  for (const message of messageRows) {
    const list = messagesByConvo.get(message.conversationId) ?? []
    list.push(message)
    messagesByConvo.set(message.conversationId, list)
  }

  const matches: MatchSummary[] = []
  for (const convo of convoRows) {
    const partnerId = convo.userAId === user.id ? convo.userBId : convo.userAId
    if (blocked.has(partnerId)) continue
    const partnerProfile = profileMap.get(partnerId)
    if (!partnerProfile) continue

    const convoMessages = messagesByConvo.get(convo.id) ?? []
    const last = convoMessages[convoMessages.length - 1]
    const lastReadAt = convo.userAId === user.id ? convo.userALastReadAt : convo.userBLastReadAt
    const unreadCount = convoMessages.filter(
      (message) =>
        message.senderId !== user.id && (!lastReadAt || message.createdAt.getTime() > lastReadAt.getTime())
    ).length
    const activityAt = convo.lastMessageAt ?? last?.createdAt ?? convo.createdAt

    matches.push({
      id: convo.id,
      partner: partnerPayload(partnerProfile),
      lastMessage: last
        ? {
            body: last.body,
            createdAt: last.createdAt.toISOString(),
            fromMe: last.senderId === user.id,
          }
        : null,
      unreadCount,
      lastMessageAt: activityAt.toISOString(),
      createdAt: convo.createdAt.toISOString(),
    })
  }
  matches.sort(
    (a, b) => new Date(b.lastMessageAt as string).getTime() - new Date(a.lastMessageAt as string).getTime()
  )

  const pending: PendingSpark[] = []
  for (const spark of outgoing) {
    if (blocked.has(spark.toUserId)) continue
    if (existingPairs.has(pairKey(user.id, spark.toUserId))) continue
    const target = profileMap.get(spark.toUserId)
    if (!target || target.isPreview) continue
    pending.push({
      userId: target.userId,
      alias: target.alias,
      avatar: target.avatar,
      areaLabel: target.areaLabel,
      note: spark.note,
      createdAt: spark.createdAt.toISOString(),
    })
  }

  const payload: ConversationsResponse = { matches, pending }
  return NextResponse.json(payload)
}
