import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAuthSession } from '@/lib/auth-server'
import { getProfileByUserId } from '@/lib/profile'
import { generateAlias } from '@/lib/alias'
import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'

export const metadata: Metadata = {
  title: 'Set up your mask',
  description: 'Choose your mask, your intentions, and the neighborhood you call yours.',
}

export const dynamic = 'force-dynamic'

export default async function OnboardingPage() {
  const session = await getAuthSession()
  if (!session?.user) redirect('/sign-in')

  const profile = await getProfileByUserId(session.user.id)
  if (profile) redirect('/map')

  return (
    <OnboardingFlow initialAlias={session.user.name?.trim() || generateAlias()} />
  )
}
