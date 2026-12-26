export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.DATABASE_URL) return

  const [{ pool }, { ensureSchema }] = await Promise.all([
    import('./lib/db'),
    import('./lib/db/migrate'),
  ])

  try {
    await ensureSchema(pool)
  } catch (error) {
    console.error('[v0] Failed to ensure database schema:', error)
  }
}
