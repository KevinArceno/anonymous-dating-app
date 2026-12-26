import { Pool } from 'pg'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

const previews = [
  {
    userId: 'preview-lamplighter',
    alias: 'Lamplighter',
    avatar: 'lantern',
    bio: 'Collector of small rituals and beautiful doors. I make playlists for specific weather.',
    promptKey: 'sunday',
    promptAnswer: 'Market flowers, a long walk, and a film nobody else has heard of.',
    intents: ['dating', 'friends'],
    lat: 41.91,
    lng: -87.68,
    areaLabel: 'Wicker Park, Chicago',
  },
  {
    userId: 'preview-sundial',
    alias: 'Sundial',
    avatar: 'tide',
    bio: 'Easygoing by daylight, overthinking by moonlight. I know every good bench on the 606.',
    promptKey: 'small',
    promptAnswer: 'The first cold night that smells like someone else’s fireplace.',
    intents: ['dating', 'friends'],
    lat: 41.92,
    lng: -87.7,
    areaLabel: 'Logan Square, Chicago',
  },
  {
    userId: 'preview-paper-moon',
    alias: 'Paper Moon',
    avatar: 'moon',
    bio: 'Poet, bartender, tender-hearted contrarian. I keep a notebook in every coat.',
    promptKey: 'small',
    promptAnswer: 'A stranger laughing at the exact page I just underlined.',
    intents: ['dating', 'community'],
    lat: 41.98,
    lng: -87.67,
    areaLabel: 'Andersonville, Chicago',
  },
  {
    userId: 'preview-fern',
    alias: 'Fern',
    avatar: 'fern',
    bio: 'Plant parent and aggressive recipe collector. I believe dinners should run long.',
    promptKey: 'way',
    promptAnswer: 'Cook something that takes all afternoon, then share it with someone who lingers.',
    intents: ['dating', 'friends'],
    lat: 41.9,
    lng: -87.69,
    areaLabel: 'Ukrainian Village, Chicago',
  },
  {
    userId: 'preview-north-star',
    alias: 'North Star',
    avatar: 'star',
    bio: 'Can name three constellations and zero small-talk icebreakers. Ask me about bad movies.',
    promptKey: 'small',
    promptAnswer: 'A late screening where the walk home is the best part.',
    intents: ['dating', 'friends'],
    lat: 41.94,
    lng: -87.65,
    areaLabel: 'Lakeview, Chicago',
  },
  {
    userId: 'preview-mothwing',
    alias: 'Mothwing',
    avatar: 'moth',
    bio: 'Archivist, amateur DJ, professional over-thinker of liner notes.',
    promptKey: 'way',
    promptAnswer: 'A rainy Friday, one record on the turntable, and nowhere else to be.',
    intents: ['dating', 'community'],
    lat: 41.86,
    lng: -87.66,
    areaLabel: 'Pilsen, Chicago',
  },
]

const circles = [
  {
    slug: 'golden-hour-walkers',
    name: 'Golden Hour Walkers',
    tagline: 'Slow loops through the neighborhood while the light is good.',
    description:
      'No pace goals, no small talk bootcamp. We meet near the boulevard, walk for an hour, and end up somewhere warm for a drink if the evening asks for it. Come alone or bring a friend.',
    cover: '/images/circles/golden-hour.webp',
    accent: 'amber',
    interest: 'Outdoors',
    meetingInfo: 'Sundays around 5pm, weather willing',
    areaLabel: 'Logan Square, Chicago',
    lat: 41.92,
    lng: -87.7,
    hostId: 'preview-sundial',
    members: ['preview-sundial', 'preview-north-star', 'preview-fern'],
  },
  {
    slug: 'night-owls-cinema',
    name: 'Night Owls Cinema',
    tagline: 'Late screenings for people who stay through the credits.',
    description:
      'A loose crew of repertory-film regulars. We pick a late show, take over a row, and argue kindly about it afterward. Nobody needs to know film theory; bring your worst opinion.',
    cover: '/images/circles/night-owls.webp',
    accent: 'dusk',
    interest: 'Film',
    meetingInfo: 'Every other Thursday, late show',
    areaLabel: 'Lakeview, Chicago',
    lat: 41.94,
    lng: -87.65,
    hostId: 'preview-north-star',
    members: ['preview-north-star', 'preview-mothwing', 'preview-paper-moon'],
  },
  {
    slug: 'slow-mornings',
    name: 'Slow Mornings',
    tagline: 'Café tables, open notebooks, and nowhere urgent to be.',
    description:
      'A weekend morning co-working club for people who romanticize a croissant. Bring whatever you are making or reading. We sit together, talk when it feels right, and stay until the coffee goes cold.',
    cover: '/images/circles/slow-mornings.webp',
    accent: 'sage',
    interest: 'Food & cafés',
    meetingInfo: 'Saturday mornings, café TBD in the group',
    areaLabel: 'Wicker Park, Chicago',
    lat: 41.91,
    lng: -87.68,
    hostId: 'preview-lamplighter',
    members: ['preview-lamplighter', 'preview-fern', 'preview-paper-moon'],
  },
  {
    slug: 'queer-poetry-circle',
    name: 'Queer Poetry Circle',
    tagline: 'A tender room for drafts, crushes, and half-finished lines.',
    description:
      'We read one poem out loud, share a page of our own if we want to, and leave the feedback kind. Open to queer writers and readers at every level. No podium, no performance.',
    cover: '/images/circles/poetry-circle.webp',
    accent: 'sage',
    interest: 'Writing',
    meetingInfo: 'Second and fourth Tuesdays at a living room in Andersonville',
    areaLabel: 'Andersonville, Chicago',
    lat: 41.98,
    lng: -87.67,
    hostId: 'preview-paper-moon',
    members: ['preview-paper-moon', 'preview-lamplighter', 'preview-mothwing'],
  },
  {
    slug: 'vinyl-and-rain',
    name: 'Vinyl & Rain',
    tagline: 'One record, one rainy night, no skip button.',
    description:
      'We take turns bringing a full album and listening to it start to finish with the lights low. Tea, wine, and the occasional heated debate about side B. All genres welcome; no vinyl collection required.',
    cover: '/images/circles/vinyl-rain.webp',
    accent: 'dusk',
    interest: 'Music',
    meetingInfo: 'Rainy Friday nights, Pilsen',
    areaLabel: 'Pilsen, Chicago',
    lat: 41.86,
    lng: -87.66,
    hostId: 'preview-mothwing',
    members: ['preview-mothwing', 'preview-north-star', 'preview-fern'],
  },
  {
    slug: 'kitchen-table-talks',
    name: 'Kitchen Table Talks',
    tagline: 'Long dinners where the pasta is handmade and the talk gets real.',
    description:
      'A rotating dinner club for competent and chaotic home cooks alike. One person hosts, everyone brings an ingredient or a story. We cook together, eat late, and never rush the last glass of wine.',
    cover: '/images/circles/kitchen-table.webp',
    accent: 'amber',
    interest: 'Cooking',
    meetingInfo: 'One Saturday a month, rotating kitchens',
    areaLabel: 'Ukrainian Village, Chicago',
    lat: 41.9,
    lng: -87.69,
    hostId: 'preview-fern',
    members: ['preview-fern', 'preview-sundial', 'preview-lamplighter'],
  },
]

async function seed() {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const previewMap = new Map(previews.map((profile) => [profile.userId, profile]))

    for (const profile of previews) {
      const email = `${profile.userId}@preview.moth.local`
      await client.query(
        `INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, now(), now())
         ON CONFLICT ("id") DO NOTHING`,
        [profile.userId, profile.alias, email]
      )
      await client.query(
        `INSERT INTO "profiles"
           ("userId", "alias", "aliasLower", "avatar", "bio", "promptKey", "promptAnswer", "intents", "lat", "lng", "areaLabel", "isVisible", "isPreview", "ageConfirmedAt", "lastActiveAt", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, true, true, now(), now(), now(), now())
         ON CONFLICT ("userId") DO UPDATE SET
           "alias" = EXCLUDED."alias",
           "aliasLower" = EXCLUDED."aliasLower",
           "avatar" = EXCLUDED."avatar",
           "bio" = EXCLUDED."bio",
           "promptKey" = EXCLUDED."promptKey",
           "promptAnswer" = EXCLUDED."promptAnswer",
           "intents" = EXCLUDED."intents",
           "lat" = EXCLUDED."lat",
           "lng" = EXCLUDED."lng",
           "areaLabel" = EXCLUDED."areaLabel",
           "isVisible" = true,
           "isPreview" = true,
           "updatedAt" = now()`,
        [
          profile.userId,
          profile.alias,
          profile.alias.toLowerCase(),
          profile.avatar,
          profile.bio,
          profile.promptKey,
          profile.promptAnswer,
          JSON.stringify(profile.intents),
          profile.lat,
          profile.lng,
          profile.areaLabel,
        ]
      )
    }

    for (const circle of circles) {
      const result = await client.query(
        `INSERT INTO "circles"
           ("slug", "name", "tagline", "description", "cover", "accent", "interest", "meetingInfo", "areaLabel", "lat", "lng", "hostId", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now())
         ON CONFLICT ("slug") DO UPDATE SET
           "name" = EXCLUDED."name",
           "tagline" = EXCLUDED."tagline",
           "description" = EXCLUDED."description",
           "cover" = EXCLUDED."cover",
           "accent" = EXCLUDED."accent",
           "interest" = EXCLUDED."interest",
           "meetingInfo" = EXCLUDED."meetingInfo",
           "areaLabel" = EXCLUDED."areaLabel",
           "lat" = EXCLUDED."lat",
           "lng" = EXCLUDED."lng",
           "hostId" = EXCLUDED."hostId"
         RETURNING "id"`,
        [
          circle.slug,
          circle.name,
          circle.tagline,
          circle.description,
          circle.cover,
          circle.accent,
          circle.interest,
          circle.meetingInfo,
          circle.areaLabel,
          circle.lat,
          circle.lng,
          circle.hostId,
        ]
      )
      const circleId = result.rows[0].id
      for (const memberId of circle.members) {
        if (!previewMap.has(memberId)) continue
        await client.query(
          `INSERT INTO "circle_members" ("circleId", "userId", "createdAt")
           VALUES ($1, $2, now())
           ON CONFLICT ("circleId", "userId") DO NOTHING`,
          [circleId, memberId]
        )
      }
    }

    await client.query('COMMIT')
    console.log(`Seeded ${previews.length} preview profiles and ${circles.length} circles.`)
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

seed().catch((error) => {
  console.error('Seed failed:', error)
  process.exit(1)
})
