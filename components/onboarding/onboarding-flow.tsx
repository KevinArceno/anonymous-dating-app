'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  EyeOff,
  Heart,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  AVATARS,
  CHICAGO_DEFAULT,
  INTENTS,
  PROMPTS,
  getPrompt,
  type AvatarKey,
  type IntentKey,
  type PromptKey,
} from '@/lib/constants'
import { ApiError, apiFetch } from '@/lib/api'
import { generateAlias } from '@/lib/alias'
import { Brand } from '@/components/brand'
import { MaskAvatar } from '@/components/mask-avatar'
import { IntentChips } from '@/components/intent-chips'
import { PromptBlock } from '@/components/prompt-block'
import { LocationPicker, type AreaValue } from '@/components/map/location-picker'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

const STEPS = [
  {
    key: 'mask',
    title: 'Mask',
    heading: 'Pick a mask. Keep your name.',
    blurb: 'Your alias and your mask are the only identity people see here. Choose the one that feels a little like you, or a little like who you would like to be.',
  },
  {
    key: 'signal',
    title: 'Signal',
    heading: 'What are you listening for?',
    blurb: 'A few honest details help the right people recognize you. There are no wrong answers, and you can change all of this later.',
  },
  {
    key: 'area',
    title: 'Area',
    heading: 'Where are you, roughly?',
    blurb: 'Enough to find your corner of the city, not enough to find your doorstep. We round your position to a roughly one-kilometer grid before it is ever stored.',
  },
] as const

const fieldInputClass =
  'h-11 rounded-xl border-input bg-background/60 px-3.5 text-base placeholder:text-muted-foreground/70 focus-visible:border-primary/60 dark:bg-background/60'

const fieldTextareaClass =
  'min-h-24 rounded-xl border-input bg-background/60 px-3.5 py-2.5 text-base leading-relaxed placeholder:text-muted-foreground/70 focus-visible:border-primary/60 dark:bg-background/60'

const intentIcons = {
  dating: Heart,
  friends: Users,
  community: Sparkles,
} as const

export function OnboardingFlow({ initialAlias }: { initialAlias: string }) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [alias, setAlias] = useState(initialAlias)
  const [avatar, setAvatar] = useState<AvatarKey>('lantern')
  const [intents, setIntents] = useState<IntentKey[]>([])
  const [bio, setBio] = useState('')
  const [promptKey, setPromptKey] = useState<PromptKey>('way')
  const [promptAnswer, setPromptAnswer] = useState('')
  const [area, setArea] = useState<AreaValue>({
    lat: CHICAGO_DEFAULT.lat,
    lng: CHICAGO_DEFAULT.lng,
    label: CHICAGO_DEFAULT.label,
  })
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const activePrompt = getPrompt(promptKey)

  function toggleIntent(key: IntentKey) {
    setIntents((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    )
    if (error) setError(null)
  }

  function goBack() {
    setError(null)
    setStep((current) => Math.max(0, current - 1))
  }

  function goNext() {
    setError(null)
    if (step === 0) {
      const cleanAlias = alias.trim()
      if (!/^[A-Za-z0-9][A-Za-z0-9 _.\-]{1,23}$/.test(cleanAlias) || !/[A-Za-z]/.test(cleanAlias)) {
        setError('Use 2–24 letters, numbers, spaces, dots or dashes for your alias.')
        return
      }
    }
    if (step === 1) {
      if (intents.length === 0) {
        setError('Choose at least one thing you are open to.')
        return
      }
      if (promptAnswer.trim().length < 6) {
        setError('Give your prompt answer a few more words — at least six characters.')
        return
      }
    }
    setStep((current) => Math.min(2, current + 1))
  }

  async function submitProfile() {
    setError(null)
    if (!ageConfirmed) {
      setError('Confirm you are 18 or older to step inside.')
      return
    }
    setIsSubmitting(true)
    try {
      await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          alias: alias.trim(),
          avatar,
          bio: bio.trim(),
          promptKey,
          promptAnswer: promptAnswer.trim(),
          intents,
          lat: area.lat,
          lng: area.lng,
          areaLabel: area.label || 'Chicago',
          ageConfirmed: true,
        }),
      })
      toast.success('You are in. Welcome to the neighborhood.')
      router.push('/map')
      router.refresh()
    } catch (submitError) {
      if (submitError instanceof ApiError && submitError.code === 'alias_taken') {
        setStep(0)
        setError(submitError.message)
      } else {
        setError(
          submitError instanceof ApiError
            ? submitError.message
            : 'We could not finish your profile. Please try again.'
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background">
      <div
        className="pointer-events-none absolute inset-0 bg-map-grid bg-map-grid-fade opacity-60"
        aria-hidden="true"
      />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <Brand href="/" markClassName="size-8" wordmarkClassName="text-2xl" />
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
            <Lock className="size-3.5 text-sage" aria-hidden="true" />
            Set up privately
          </span>
        </header>

        <main className="grid flex-1 items-start gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center lg:gap-14">
          <section aria-labelledby="onboarding-heading" className="w-full max-w-2xl">
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <span>
                  Step {step + 1} of 3 · {STEPS[step].title}
                </span>
                <span>{Math.round(((step + 1) / 3) * 100)}%</span>
              </div>
              <div
                className="h-1 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label="Profile setup progress"
                aria-valuemin={1}
                aria-valuemax={3}
                aria-valuenow={step + 1}
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                  style={{ width: `${((step + 1) / 3) * 100}%` }}
                />
              </div>
            </div>

            <h1
              id="onboarding-heading"
              className="font-serif text-4xl leading-[1.05] tracking-tight text-foreground sm:text-5xl"
            >
              {STEPS[step].heading}
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
              {STEPS[step].blurb}
            </p>

            <div className="mt-7">
              {step === 0 && (
                <div className="flex flex-col gap-6">
                  <Field>
                    <FieldLabel htmlFor="onboarding-alias">Your alias</FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id="onboarding-alias"
                        value={alias}
                        onChange={(event) => {
                          setAlias(event.target.value)
                          if (error) setError(null)
                        }}
                        maxLength={24}
                        autoComplete="nickname"
                        placeholder="Quiet Moth"
                        className={fieldInputClass}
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
                        Shuffle
                      </Button>
                    </div>
                    <FieldDescription>
                      This is the only name people see. 2–24 characters: letters, numbers, spaces,
                      dots and dashes.
                    </FieldDescription>
                  </Field>

                  <fieldset>
                    <legend className="mb-2 text-sm font-medium text-foreground">
                      Choose your mask
                    </legend>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {AVATARS.map((option) => (
                        <label
                          key={option.key}
                          className="group relative cursor-pointer overflow-hidden rounded-2xl border border-border bg-card/70 p-2.5 transition-all hover:border-foreground/25 has-[:checked]:border-primary/70 has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40"
                        >
                          <input
                            type="radio"
                            name="onboarding-avatar"
                            value={option.key}
                            checked={avatar === option.key}
                            onChange={() => {
                              setAvatar(option.key)
                              if (error) setError(null)
                            }}
                            className="sr-only"
                          />
                          <span className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-muted">
                            <Image
                              src={option.src}
                              alt=""
                              fill
                              sizes="(max-width: 640px) 45vw, 200px"
                              className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                            />
                          </span>
                          <span className="mt-2.5 flex items-start justify-between gap-2">
                            <span>
                              <span className="block font-serif text-lg leading-tight text-foreground">
                                {option.label}
                              </span>
                              <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                                {option.note}
                              </span>
                            </span>
                            <span
                              className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border border-border text-transparent transition-colors group-has-[:checked]:border-primary group-has-[:checked]:bg-primary group-has-[:checked]:text-primary-foreground"
                              aria-hidden="true"
                            >
                              <Check className="size-3" strokeWidth={3} />
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              )}

              {step === 1 && (
                <div className="flex flex-col gap-6">
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium text-foreground">
                      I am open to…
                    </legend>
                    <div className="grid gap-2.5">
                      {INTENTS.map((intent) => {
                        const Icon = intentIcons[intent.key]
                        const checked = intents.includes(intent.key)
                        return (
                          <label
                            key={intent.key}
                            className="group flex cursor-pointer items-start gap-3.5 rounded-2xl border border-border bg-card/70 p-4 transition-all hover:border-foreground/25 has-[:checked]:border-primary/60 has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleIntent(intent.key)}
                              className="sr-only"
                            />
                            <span
                              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"
                              aria-hidden="true"
                            >
                              <Icon className="size-5" />
                            </span>
                            <span className="flex-1">
                              <span className="block text-base font-medium text-foreground">
                                {intent.label}
                              </span>
                              <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                                {intent.description}
                              </span>
                            </span>
                            <span
                              className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-md border border-border text-transparent transition-colors group-has-[:checked]:border-primary group-has-[:checked]:bg-primary group-has-[:checked]:text-primary-foreground"
                              aria-hidden="true"
                            >
                              <Check className="size-3" strokeWidth={3} />
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>

                  <Field>
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel htmlFor="onboarding-bio">A little about you</FieldLabel>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {bio.length}/200
                      </span>
                    </div>
                    <Textarea
                      id="onboarding-bio"
                      value={bio}
                      onChange={(event) => setBio(event.target.value)}
                      maxLength={200}
                      rows={3}
                      placeholder="Tuesday person. Makes a mean soup. Will always choose the window seat."
                      className={fieldTextareaClass}
                    />
                    <FieldDescription>
                      Skip real names, workplaces, or exact addresses. Let the mask do the work.
                    </FieldDescription>
                  </Field>

                  <div className="flex flex-col gap-4">
                    <div>
                      <p className="mb-2 text-sm font-medium text-foreground">
                        Answer one prompt
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {PROMPTS.map((prompt) => (
                          <label
                            key={prompt.key}
                            className="cursor-pointer rounded-full border border-border bg-background/50 px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground has-[:checked]:border-primary/60 has-[:checked]:bg-primary/10 has-[:checked]:text-primary has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40"
                          >
                            <input
                              type="radio"
                              name="onboarding-prompt"
                              value={prompt.key}
                              checked={promptKey === prompt.key}
                              onChange={() => {
                                setPromptKey(prompt.key)
                                if (error) setError(null)
                              }}
                              className="sr-only"
                            />
                            {prompt.label}
                          </label>
                        ))}
                      </div>
                    </div>

                    <Field>
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel
                          htmlFor="onboarding-prompt-answer"
                          className="font-serif text-xl leading-snug font-normal text-foreground"
                        >
                          {activePrompt.label}…
                        </FieldLabel>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {promptAnswer.length}/180
                        </span>
                      </div>
                      <Textarea
                        id="onboarding-prompt-answer"
                        value={promptAnswer}
                        onChange={(event) => {
                          setPromptAnswer(event.target.value)
                          if (error) setError(null)
                        }}
                        maxLength={180}
                        rows={3}
                        placeholder={activePrompt.placeholder}
                        className={fieldTextareaClass}
                      />
                      <FieldDescription>
                        Finish the sentence. Keep it under 180 characters.
                      </FieldDescription>
                    </Field>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-col gap-5">
                  <LocationPicker
                    value={area}
                    onChange={(next) => {
                      setArea(next)
                      if (error) setError(null)
                    }}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/70 p-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"
                        aria-hidden="true"
                      >
                        <MapPin className="size-5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Approximate area
                        </p>
                        <p className="text-base font-medium text-foreground">
                          {area.label || 'Chicago'}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                      About 1 km of blur
                    </span>
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-card/70 p-4 text-sm has-[:checked]:border-primary/50 has-[:checked]:bg-primary/5">
                    <input
                      type="checkbox"
                      checked={ageConfirmed}
                      onChange={(event) => {
                        setAgeConfirmed(event.target.checked)
                        if (error) setError(null)
                      }}
                      className="mt-0.5 size-4 accent-[var(--primary)]"
                    />
                    <span className="leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground">
                        I am 18 or older, and I agree to keep this space kind.
                      </span>{' '}
                      No harassment, no impersonation, no sharing anyone’s private details. Moth can
                      remove accounts that break that trust.
                    </span>
                  </label>

                  <ul className="grid gap-2 sm:grid-cols-3">
                    {[
                      {
                        icon: ShieldCheck,
                        title: '~1 km blur',
                        copy: 'A grid, not your GPS.',
                      },
                      {
                        icon: EyeOff,
                        title: 'No exact pins',
                        copy: 'People see a neighborhood.',
                      },
                      {
                        icon: Lock,
                        title: 'Yours to change',
                        copy: 'Move your area anytime.',
                      },
                    ].map((item) => (
                      <li
                        key={item.title}
                        className="rounded-2xl border border-border bg-card/50 p-3.5"
                      >
                        <item.icon className="size-4 text-sage" aria-hidden="true" />
                        <p className="mt-2 text-sm font-medium text-foreground">{item.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {item.copy}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
              >
                {error}
              </p>
            )}

            <div className="mt-7 flex items-center justify-between gap-3">
              {step > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={goBack}
                  disabled={isSubmitting}
                  className="rounded-xl"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Back
                </Button>
              ) : (
                <span />
              )}

              {step < 2 ? (
                <Button
                  type="button"
                  size="lg"
                  onClick={goNext}
                  className="h-11 rounded-xl px-6 text-base"
                >
                  Continue
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  onClick={submitProfile}
                  disabled={isSubmitting}
                  className="h-11 rounded-xl px-6 text-base"
                >
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  {isSubmitting ? 'Finding your corner…' : 'Step inside'}
                </Button>
              )}
            </div>
          </section>

          <aside className="hidden lg:block" aria-label="Your profile preview">
            <div className="sticky top-8">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                How you will appear
              </p>
              <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-black/30">
                <div className="relative h-28">
                  <Image
                    src="/images/hero-city.webp"
                    alt=""
                    fill
                    sizes="340px"
                    className="object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
                </div>
                <div className="-mt-10 px-5 pb-5">
                  <MaskAvatar
                    avatar={avatar}
                    size="2xl"
                    alt="Your selected mask"
                    className="ring-4 ring-card"
                  />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-3xl leading-none tracking-tight text-foreground">
                      {alias.trim() || 'Your alias'}
                    </h2>
                    <span className="rounded-full border border-border bg-background/50 px-2.5 py-1 text-xs text-muted-foreground">
                      {area.label || 'Your area'}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {bio.trim() ||
                      'Your bio will show up here. Keep it warm, specific, and free of real names.'}
                  </p>
                  <PromptBlock
                    className="mt-5"
                    promptKey={promptKey}
                    answer={promptAnswer.trim() || activePrompt.placeholder}
                  />
                  <div className="mt-5 border-t border-border pt-4">
                    <IntentChips intents={intents} />
                    {intents.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        Your intentions will sit here.
                      </p>
                    )}
                  </div>
                  <div className="mt-5 flex items-start gap-2 rounded-xl border border-sage/20 bg-sage/10 p-3 text-xs leading-relaxed text-sage">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    People see this card, a blurred area, and a distance band. Never your email,
                    exact pin, or legal name.
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </main>
      </div>
    </div>
  )
}
