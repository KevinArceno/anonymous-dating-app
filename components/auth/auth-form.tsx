'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { authClient } from '@/lib/auth-client'
import { generateAlias } from '@/lib/alias'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'

type AuthMode = 'sign-in' | 'sign-up'

const inputClass =
  'h-11 rounded-xl border-input bg-background/60 px-3.5 text-base placeholder:text-muted-foreground/70 focus-visible:border-primary/60 dark:bg-background/60'

export function AuthForm({
  mode,
  suggestedAlias,
}: {
  mode: AuthMode
  suggestedAlias?: string
}) {
  const router = useRouter()
  const isSignUp = mode === 'sign-up'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [alias, setAlias] = useState(suggestedAlias ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter an email address so we can keep your account safe.')
      return
    }
    if (password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }

    const cleanAlias = alias.trim() || suggestedAlias || ''
    if (isSignUp) {
      if (!/^[A-Za-z0-9][A-Za-z0-9 _.\-]{1,23}$/.test(cleanAlias)) {
        setError('Use 2–24 letters, numbers, spaces, dots or dashes for your alias.')
        return
      }
    }

    setIsSubmitting(true)
    try {
      if (isSignUp) {
        const result = await authClient.signUp.email({
          email: normalizedEmail,
          password,
          name: cleanAlias,
        })
        if (result.error) {
          setError('We could not create that account. If you have been here before, sign in instead.')
          return
        }
        toast.success('You are in. Now pick the mask that fits.')
      } else {
        const result = await authClient.signIn.email({
          email: normalizedEmail,
          password,
        })
        if (result.error) {
          setError('That email and password do not match. Try again?')
          return
        }
        toast.success('Welcome back.')
      }
      router.push('/map')
      router.refresh()
    } catch {
      setError('The door stuck for a second. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="w-full max-w-md rounded-3xl border border-border bg-card/85 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
      <div className="mb-7 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          {isSignUp ? 'A private way in' : 'Welcome back'}
        </p>
        <h1 className="font-serif text-4xl leading-[1.05] tracking-tight text-foreground sm:text-5xl">
          {isSignUp ? (
            <>
              Make yourself
              <br />a <em className="text-primary">mask.</em>
            </>
          ) : (
            <>
              Back into
              <br />the <em className="text-primary">light.</em>
            </>
          )}
        </h1>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground sm:text-base">
          {isSignUp
            ? 'One email, one password, no real name required. Your alias is all anyone else sees.'
            : 'Your corner of the city is still here. Let us get you back to it.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {isSignUp && (
          <Field>
            <FieldLabel htmlFor="auth-alias">Your alias for now</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="auth-alias"
                name="alias"
                value={alias}
                onChange={(event) => {
                  setAlias(event.target.value)
                  if (error) setError(null)
                }}
                maxLength={24}
                autoComplete="nickname"
                placeholder="Quiet Moth"
                className={inputClass}
              />
              <Button
                type="button"
                variant="outline"
                className="h-11 shrink-0 rounded-xl border-input bg-background/60 px-3"
                onClick={() => {
                  setAlias(generateAlias())
                  if (error) setError(null)
                }}
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Shuffle</span>
                <span className="sr-only sm:hidden">Suggest another alias</span>
              </Button>
            </div>
            <FieldDescription>
              Just for now — you will choose your mask and final alias next.
            </FieldDescription>
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="auth-email">Email</FieldLabel>
          <Input
            id="auth-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (error) setError(null)
            }}
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            className={inputClass}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="auth-password">Password</FieldLabel>
          <div className="relative">
            <Input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (error) setError(null)
              }}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
              className={`${inputClass} pr-11`}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </Field>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1 h-11 rounded-xl text-base">
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting
            ? isSignUp
              ? 'Making your mask…'
              : 'Opening the door…'
            : isSignUp
              ? 'Create my account'
              : 'Sign in'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {isSignUp ? (
          <>
            Already have a key?{' '}
            <Link href="/sign-in" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to Moth?{' '}
            <Link href="/sign-up" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
              Make a mask
            </Link>
          </>
        )}
      </p>
      <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
        By continuing you confirm you are 18 or older and agree to keep this space kind. No real
        names or exact addresses, please.
      </p>
    </section>
  )
}
