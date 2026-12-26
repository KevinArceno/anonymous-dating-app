import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth-server'
import { getProfileByUserId } from '@/lib/profile'
import { MapExplorer } from '@/components/map/map-explorer'

export const metadata: Metadata = {
  title: 'Map',
  description: 'Approximate people and circles near your corner of the city.',
}

export const dynamic = 'force-dynamic'

export default async function MapPage() {
  const user = await getAuthUser()
  if (!user) redirect('/sign-in')

  const profile = await getProfileByUserId(user.id)
  if (!profile || profile.lat === null || profile.lng === null) redirect('/onboarding')

  return (
    <MapExplorer
      viewer={{
        alias: profile.alias,
        avatar: profile.avatar,
        lat: profile.lat,
        lng: profile.lng,
        areaLabel: profile.areaLabel,
      }}
    />
  )
}
