import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth-server'
import { getProfileByUserId, publicSelfClient } from '@/lib/profile'
import { ProfileSettings } from '@/components/you/profile-settings'

export const metadata: Metadata = {
  title: 'You',
  description: 'Your mask, your area, and the doors you have closed.',
}

export const dynamic = 'force-dynamic'

export default async function YouPage() {
  const user = await getAuthUser()
  if (!user) redirect('/sign-in')

  const profile = await getProfileByUserId(user.id)
  if (!profile) redirect('/onboarding')

  return <ProfileSettings initialProfile={publicSelfClient(profile)} />
}
