import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

// Better Auth tables. Column names are camelCase to match Better Auth's defaults.
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  userId: text('userId').notNull().unique(),
  alias: text('alias').notNull(),
  aliasLower: text('aliasLower').notNull().unique(),
  avatar: text('avatar').notNull().default('lantern'),
  bio: text('bio').notNull().default(''),
  promptKey: text('promptKey'),
  promptAnswer: text('promptAnswer'),
  intents: jsonb('intents').$type<string[]>().notNull().default([]),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  areaLabel: text('areaLabel').notNull().default(''),
  isVisible: boolean('isVisible').notNull().default(true),
  isPreview: boolean('isPreview').notNull().default(false),
  ageConfirmedAt: timestamp('ageConfirmedAt'),
  lastActiveAt: timestamp('lastActiveAt').notNull().defaultNow(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const circles = pgTable('circles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline').notNull(),
  description: text('description').notNull(),
  cover: text('cover').notNull(),
  accent: text('accent').notNull().default('amber'),
  interest: text('interest').notNull(),
  meetingInfo: text('meetingInfo').notNull(),
  areaLabel: text('areaLabel').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  hostId: text('hostId').notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const circleMembers = pgTable('circle_members', {
  id: serial('id').primaryKey(),
  circleId: integer('circleId').notNull(),
  userId: text('userId').notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const sparks = pgTable('sparks', {
  id: serial('id').primaryKey(),
  fromUserId: text('fromUserId').notNull(),
  toUserId: text('toUserId').notNull(),
  note: text('note'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  userAId: text('userAId').notNull(),
  userBId: text('userBId').notNull(),
  userALastReadAt: timestamp('userALastReadAt'),
  userBLastReadAt: timestamp('userBLastReadAt'),
  lastMessageAt: timestamp('lastMessageAt'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversationId').notNull(),
  senderId: text('senderId').notNull(),
  body: text('body').notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const blocks = pgTable('blocks', {
  id: serial('id').primaryKey(),
  blockerId: text('blockerId').notNull(),
  blockedId: text('blockedId').notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reporterId: text('reporterId').notNull(),
  targetUserId: text('targetUserId').notNull(),
  reason: text('reason').notNull(),
  details: text('details'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export type Profile = typeof profiles.$inferSelect
export type Circle = typeof circles.$inferSelect
export type Conversation = typeof conversations.$inferSelect
export type Message = typeof messages.$inferSelect
