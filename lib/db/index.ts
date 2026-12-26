import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDatabase = globalThis as unknown as { mothPool?: Pool }

export const pool =
  globalForDatabase.mothPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  })

if (process.env.NODE_ENV !== 'production') {
  globalForDatabase.mothPool = pool
}

export const db = drizzle(pool, { schema })
