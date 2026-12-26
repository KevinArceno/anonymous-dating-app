import { Pool } from 'pg'
import { ensureSchema } from '../lib/db/migrate.ts'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

try {
  await ensureSchema(pool)
  console.log('Database schema is up to date.')
} finally {
  await pool.end()
}
