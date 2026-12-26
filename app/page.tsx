import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth-server'
import { LandingHeader } from '@/components/landing/landing-header'
import { Hero } from '@/components/landing/hero'
import { HowItWorks } from '@/components/landing/how-it-works'
import { PrivacySection } from '@/components/landing/privacy-section'
import { CirclesPreview } from '@/components/landing/circles-preview'
import { ClosingCta } from '@/components/landing/closing-cta'
import { LandingFooter } from '@/components/landing/landing-footer'

export const dynamic = 'force-dynamic'

export default async function LandingPage() {
  const user = await getAuthUser()
  if (user) redirect('/map')

  return (
    <div className="min-h-dvh bg-background">
      <LandingHeader />
      <main>
        <Hero />
        <HowItWorks />
        <PrivacySection />
        <CirclesPreview />
        <ClosingCta />
      </main>
      <LandingFooter />
    </div>
  )
}
