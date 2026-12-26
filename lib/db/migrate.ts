import type { Pool } from 'pg'

/**
 * Idempotent DDL for the schema in lib/db/schema.ts.
 * Better Auth refuses to serve requests when its tables are missing, so this
 * runs at server start (instrumentation.ts) and repairs partially provisioned
 * databases before the first request arrives.
 */
const tables: Array<{ name: string; columns: string[] }> = [
  {
    name: 'user',
    columns: [
      '"id" text PRIMARY KEY NOT NULL',
      '"name" text NOT NULL',
      '"email" text NOT NULL',
      '"emailVerified" boolean NOT NULL DEFAULT false',
      '"image" text',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
      '"updatedAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'session',
    columns: [
      '"id" text PRIMARY KEY NOT NULL',
      '"expiresAt" timestamp NOT NULL',
      '"token" text NOT NULL',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
      '"updatedAt" timestamp NOT NULL DEFAULT now()',
      '"ipAddress" text',
      '"userAgent" text',
      '"userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE',
    ],
  },
  {
    name: 'account',
    columns: [
      '"id" text PRIMARY KEY NOT NULL',
      '"accountId" text NOT NULL',
      '"providerId" text NOT NULL',
      '"userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE',
      '"accessToken" text',
      '"refreshToken" text',
      '"idToken" text',
      '"accessTokenExpiresAt" timestamp',
      '"refreshTokenExpiresAt" timestamp',
      '"scope" text',
      '"password" text',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
      '"updatedAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'verification',
    columns: [
      '"id" text PRIMARY KEY NOT NULL',
      '"identifier" text NOT NULL',
      '"value" text NOT NULL',
      '"expiresAt" timestamp NOT NULL',
      '"createdAt" timestamp DEFAULT now()',
      '"updatedAt" timestamp DEFAULT now()',
    ],
  },
  {
    name: 'profiles',
    columns: [
      '"id" serial PRIMARY KEY NOT NULL',
      '"userId" text NOT NULL UNIQUE',
      '"alias" text NOT NULL',
      '"aliasLower" text NOT NULL UNIQUE',
      '"avatar" text NOT NULL DEFAULT \'lantern\'',
      '"bio" text NOT NULL DEFAULT \'\'',
      '"promptKey" text',
      '"promptAnswer" text',
      '"intents" jsonb NOT NULL DEFAULT \'[]\'::jsonb',
      '"lat" double precision',
      '"lng" double precision',
      '"areaLabel" text NOT NULL DEFAULT \'\'',
      '"isVisible" boolean NOT NULL DEFAULT true',
      '"isPreview" boolean NOT NULL DEFAULT false',
      '"ageConfirmedAt" timestamp',
      '"lastActiveAt" timestamp NOT NULL DEFAULT now()',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
      '"updatedAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'circles',
    columns: [
      '"id" serial PRIMARY KEY NOT NULL',
      '"slug" text NOT NULL UNIQUE',
      '"name" text NOT NULL',
      '"tagline" text NOT NULL',
      '"description" text NOT NULL',
      '"cover" text NOT NULL',
      '"accent" text NOT NULL DEFAULT \'amber\'',
      '"interest" text NOT NULL',
      '"meetingInfo" text NOT NULL',
      '"areaLabel" text NOT NULL',
      '"lat" double precision NOT NULL',
      '"lng" double precision NOT NULL',
      '"hostId" text NOT NULL',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'circle_members',
    columns: [
      '"id" serial PRIMARY KEY NOT NULL',
      '"circleId" integer NOT NULL',
      '"userId" text NOT NULL',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'sparks',
    columns: [
      '"id" serial PRIMARY KEY NOT NULL',
      '"fromUserId" text NOT NULL',
      '"toUserId" text NOT NULL',
      '"note" text',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'conversations',
    columns: [
      '"id" serial PRIMARY KEY NOT NULL',
      '"userAId" text NOT NULL',
      '"userBId" text NOT NULL',
      '"userALastReadAt" timestamp',
      '"userBLastReadAt" timestamp',
      '"lastMessageAt" timestamp',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'messages',
    columns: [
      '"id" serial PRIMARY KEY NOT NULL',
      '"conversationId" integer NOT NULL',
      '"senderId" text NOT NULL',
      '"body" text NOT NULL',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'blocks',
    columns: [
      '"id" serial PRIMARY KEY NOT NULL',
      '"blockerId" text NOT NULL',
      '"blockedId" text NOT NULL',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
  {
    name: 'reports',
    columns: [
      '"id" serial PRIMARY KEY NOT NULL',
      '"reporterId" text NOT NULL',
      '"targetUserId" text NOT NULL',
      '"reason" text NOT NULL',
      '"details" text',
      '"createdAt" timestamp NOT NULL DEFAULT now()',
    ],
  },
]

const indexes = [
  'CREATE UNIQUE INDEX IF NOT EXISTS "user_email_unique" ON "user" ("email")',
  'CREATE UNIQUE INDEX IF NOT EXISTS "session_token_unique" ON "session" ("token")',
  'CREATE UNIQUE INDEX IF NOT EXISTS "profiles_userId_unique" ON "profiles" ("userId")',
  'CREATE UNIQUE INDEX IF NOT EXISTS "profiles_aliasLower_unique" ON "profiles" ("aliasLower")',
  'CREATE UNIQUE INDEX IF NOT EXISTS "circles_slug_unique" ON "circles" ("slug")',
]

function columnName(definition: string) {
  return definition.split(' ')[0]
}

export async function ensureSchema(pool: Pool) {
  const { rows } = await pool.query<{ table_name: string; column_name: string }>(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = current_schema()`,
  )

  const existing = new Map<string, Set<string>>()
  for (const row of rows) {
    const columns = existing.get(row.table_name) ?? new Set<string>()
    columns.add(row.column_name)
    existing.set(row.table_name, columns)
  }

  for (const table of tables) {
    const columns = existing.get(table.name)
    if (!columns) {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS "${table.name}" (${table.columns.join(', ')})`,
      )
      continue
    }
    for (const column of table.columns) {
      const name = columnName(column)
      if (columns.has(name.slice(1, -1))) continue
      const definition = column.replace(/^"([^"]+)"\s+/, '')
      await pool.query(
        `ALTER TABLE "${table.name}" ADD COLUMN IF NOT EXISTS ${name} ${definition}`,
      )
    }
  }

  for (const statement of indexes) {
    await pool.query(statement)
  }
}
