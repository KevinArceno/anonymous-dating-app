import { redirect } from 'next/navigation'
import { getAuthSession } from '@/lib/auth-server'
import { getProfileByUserId } from '@/lib/profile'
import { AppShell } from '@/components/app-shell'

export const dynamic = 'force-dynamic'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getAuthSession()
  if (!session?.user) redirect('/sign-in')

  const profile = await getProfileByUserId(session.user.id)
  if (!profile) redirect('/onboarding')

  return (
    <AppShell
      viewer={{
        userId: session.user.id,
        alias: profile.alias,
        avatar: profile.avatar,
        areaLabel: profile.areaLabel,
        isVisible: profile.isVisible,
      }}
    >
      {children}
    </AppShell>
  )
}
