import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth-server'
import { generateAlias } from '@/lib/alias'
import { AuthForm } from '@/components/auth/auth-form'
import { AuthAside } from '@/components/auth/auth-aside'

export const metadata: Metadata = {
  title: 'Make a mask',
  description: 'Create an anonymous account for your corner of the city.',
}

export const dynamic = 'force-dynamic'

export default async function SignUpPage() {
  const user = await getAuthUser()
  if (user) redirect('/map')
  return (
    <div className="grid w-full max-w-5xl items-center gap-14 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
      <AuthForm mode="sign-up" suggestedAlias={generateAlias()} />
      <AuthAside />
    </div>
  )
}
