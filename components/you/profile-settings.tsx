'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import useSWR, { useSWRConfig } from 'swr'
import {
  Check,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  UserX,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, apiFetch, fetcher } from '@/lib/api'
import { authClient } from '@/lib/auth-client'
import {
  AVATARS,
  INTENTS,
  PROMPTS,
  getPrompt,
  type AvatarKey,
  type IntentKey,
  type PromptKey,
} from '@/lib/constants'
import type { SelfProfileClient } from '@/lib/profile'
import type { BlockedProfile } from '@/lib/types'
import { cn } from '@/lib/utils'
import { MaskAvatar } from '@/components/mask-avatar'
import { IntentChips } from '@/components/intent-chips'
import { PromptBlock } from '@/components/prompt-block'
import { AreaDialog, type AreaTarget } from '@/components/map/area-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

const inputClass =
  'h-11 rounded-xl border-input bg-background/60 px-3.5 text-base placeholder:text-muted-foreground/70 focus-visible:border-primary/60 dark:bg-background/60'
const textareaClass =
  'min-h-24 rounded-xl border-input bg-background/60 px-3.5 py-2.5 text-base leading-relaxed placeholder:text-muted-foreground/70 focus-visible:border-primary/60 dark:bg-background/60'

const INTENT_ICONS = {
  dating: Heart,
  friends: Users,
  community: Sparkles,
} as const

function asAvatarKey(value: string): AvatarKey {
  return AVATARS.some((avatar) => avatar.key === value) ? (value as AvatarKey) : 'lantern'
}

function asPromptKey(value: string | null): PromptKey {
  return PROMPTS.some((prompt) => prompt.key === value) ? (value as PromptKey) : 'way'
}

export function ProfileSettings({ initialProfile }: { initialProfile: SelfProfileClient }) {
  const router = useRouter()
  const { mutate: globalMutate } = useSWRConfig()
  const [profile, setProfile] = useState(initialProfile)
  const [alias, setAlias] = useState(initialProfile.alias)
  const [avatar, setAvatar] = useState<AvatarKey>(asAvatarKey(initialProfile.avatar))
  const [bio, setBio] = useState(initialProfile.bio)
  const [promptKey, setPromptKey] = useState<PromptKey>(asPromptKey(initialProfile.promptKey))
  const [promptAnswer, setPromptAnswer] = useState(initialProfile.promptAnswer ?? '')
  const [intents, setIntents] = useState<IntentKey[]>(initialProfile.intents as IntentKey[])
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isVisibilitySaving, setIsVisibilitySaving] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [areaOpen, setAreaOpen] = useState(false)
  const [unblockingId, setUnblockingId] = useState<string | null>(null)

  const { data: blocksData, mutate: mutateBlocks } = useSWR<{ blocked: BlockedProfile[] }>(
    '/api/blocks',
    fetcher
  )
  const blocked = blocksData?.blocked ?? []
  const activePrompt = getPrompt(promptKey)

  function toggleIntent(key: IntentKey) {
    setIntents((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    )
    if (formError) setFormError(null)
  }

  async function saveProfile() {
    setFormError(null)
    const cleanAlias = alias.trim()
    if (!/^[A-Za-z0-9][A-Za-z0-9 _.\-]{1,23}$/.test(cleanAlias) || !/[A-Za-z]/.test(cleanAlias)) {
      setFormError('Use 2–24 letters, numbers, spaces, dots or dashes for your alias.')
      return
    }
    if (intents.length === 0) {
      setFormError('Choose at least one thing you are open to.')
      return
    }
    if (promptAnswer.trim().length < 6) {
      setFormError('Give your prompt answer a few more words — at least six characters.')
      return
    }

    setIsSaving(true)
    try {
      const result = await apiFetch<{ profile: SelfProfileClient }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          alias: cleanAlias,
          avatar,
          bio: bio.trim(),
          promptKey,
          promptAnswer: promptAnswer.trim(),
          intents,
        }),
      })
      const saved = result.profile
      setProfile(saved)
      setAlias(saved.alias)
      setBio(saved.bio)
      setPromptKey(asPromptKey(saved.promptKey))
      setPromptAnswer(saved.promptAnswer ?? '')
      setIntents(saved.intents as IntentKey[])
      toast.success('Your mask is updated.')
      router.refresh()
    } catch (saveError) {
      setFormError(
        saveError instanceof ApiError ? saveError.message : 'We could not save that just now.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleVisibility(next: boolean) {
    const previous = profile.isVisible
    setProfile((current) => ({ ...current, isVisible: next }))
    setIsVisibilitySaving(true)
    try {
      const result = await apiFetch<{ profile: SelfProfileClient }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ isVisible: next }),
      })
      setProfile(result.profile)
      toast.success(
        next
          ? 'You are visible on the map again.'
          : 'You are hidden from the map. You can still browse circles and chat.'
      )
      router.refresh()
    } catch (visibilityError) {
      setProfile((current) => ({ ...current, isVisible: previous }))
      toast.error(
        visibilityError instanceof ApiError
          ? visibilityError.message
          : 'We could not change that just now.'
      )
    } finally {
      setIsVisibilitySaving(false)
    }
  }

  function handleAreaSaved(area: AreaTarget) {
    setProfile((current) => ({
      ...current,
      lat: area.lat,
      lng: area.lng,
      areaLabel: area.label,
    }))
    router.refresh()
  }

  async function unblock(userId: string, targetAlias: string) {
    setUnblockingId(userId)
    try {
      await apiFetch(`/api/blocks?targetUserId=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      })
      toast.success(`${targetAlias} can appear on your map again.`)
      await mutateBlocks()
      void globalMutate('/api/map')
    } catch (unblockError) {
      toast.error(
        unblockError instanceof ApiError ? unblockError.message : 'We could not unblock them.'
      )
    } finally {
      setUnblockingId(null)
    }
  }

  async function signOut() {
    setIsSigningOut(true)
    try {
      await authClient.signOut()
      toast.success('Signed out. This device will forget you.')
      router.push('/')
      router.refresh()
    } catch {
      toast.error('We could not sign you out just now. Please try again.')
      setIsSigningOut(false)
    }
  }

  const areaCurrent: AreaTarget = {
    lat: profile.lat ?? 41.9,
    lng: profile.lng ?? -87.68,
    label: profile.areaLabel || 'Chicago',
  }

  return (
    <>
      <header className="mb-7 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Your mask</p>
        <h1 className="mt-2 font-serif text-4xl leading-[1.04] tracking-tight text-foreground sm:text-5xl">
          The shape you take <em className="text-primary">here.</em>
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Change how people see you, where you are roughly, and who gets to stay in your view.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <h2 className="font-serif text-2xl leading-tight tracking-tight text-foreground">
              Mask &amp; alias
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The part of you that other people meet first.
            </p>

            <div className="mt-5 flex flex-col gap-6">
              <Field>
                <FieldLabel htmlFor="profile-alias">Your alias</FieldLabel>
                <div className="flex gap-2">
                  <Input
                    id="profile-alias"
                    value={alias}
                    onChange={(event) => {
                      setAlias(event.target.value)
                      if (formError) setFormError(null)
                    }}
                    maxLength={24}
                    autoComplete="nickname"
                    className={inputClass}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 shrink-0 rounded-xl border-input bg-background/60 px-3"
                    onClick={() => {
                      const options = ['Quiet Moth', 'Paper Lantern', 'Hushed Wren', 'Low Tide', 'Amber Finch', 'Moonlit Kite', 'Late Sparrow', 'Soft Ember']
                      const current = alias.trim()
                      const next = options[Math.floor(Math.random() * options.length)]
                      setAlias(next === current ? `${next} II` : next)
                      if (formError) setFormError(null)
                    }}
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Shuffle
                  </Button>
                </div>
                <FieldDescription>
                  2–24 characters: letters, numbers, spaces, dots and dashes.
                </FieldDescription>
              </Field>

              <fieldset>
                <legend className="mb-2 text-sm font-medium text-foreground">
                  Your mask
                </legend>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {AVATARS.map((option) => (
                    <label
                      key={option.key}
                      className="group cursor-pointer rounded-2xl border border-border bg-background/40 p-2 transition-all hover:border-foreground/25 has-[:checked]:border-primary/70 has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40"
                    >
                      <input
                        type="radio"
                        name="profile-avatar"
                        value={option.key}
                        checked={avatar === option.key}
                        onChange={() => {
                          setAvatar(option.key)
                          if (formError) setFormError(null)
                        }}
                        className="sr-only"
                      />
                      <span className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-muted">
                        <Image
                          src={option.src}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 40vw, 180px"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                        {avatar === option.key && (
                          <span
                            className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow"
                            aria-hidden="true"
                          >
                            <Check className="size-3" strokeWidth={3} />
                          </span>
                        )}
                      </span>
                      <span className="mt-2 flex items-center justify-between gap-1 px-0.5 pb-0.5">
                        <span className="text-sm font-medium text-foreground">{option.label}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <h2 className="font-serif text-2xl leading-tight tracking-tight text-foreground">
              Signal &amp; words
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A few honest details so the right people recognize you.
            </p>

            <div className="mt-5 flex flex-col gap-6">
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-foreground">
                  I am open to…
                </legend>
                <div className="flex flex-wrap gap-2">
                  {INTENTS.map((intent) => {
                    const Icon = INTENT_ICONS[intent.key]
                    return (
                      <label
                        key={intent.key}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/50 px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground has-[:checked]:border-primary/60 has-[:checked]:bg-primary/10 has-[:checked]:text-primary has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40"
                      >
                        <input
                          type="checkbox"
                          checked={intents.includes(intent.key)}
                          onChange={() => toggleIntent(intent.key)}
                          className="sr-only"
                        />
                        <Icon className="size-4" aria-hidden="true" />
                        {intent.label}
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <Field>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="profile-bio">A little about you</FieldLabel>
                  <span className="text-xs tabular-nums text-muted-foreground">{bio.length}/200</span>
                </div>
                <Textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  maxLength={200}
                  rows={3}
                  placeholder="Tuesday person. Makes a mean soup. Will always choose the window seat."
                  className={textareaClass}
                />
                <FieldDescription>
                  Skip real names, workplaces, or exact addresses. Let the mask do the work.
                </FieldDescription>
              </Field>

              <div className="flex flex-col gap-4">
                <div>
                  <p className="mb-2 text-sm font-medium text-foreground">Your prompt</p>
                  <div className="flex flex-wrap gap-2">
                    {PROMPTS.map((prompt) => (
                      <label
                        key={prompt.key}
                        className="cursor-pointer rounded-full border border-border bg-background/50 px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground has-[:checked]:border-primary/60 has-[:checked]:bg-primary/10 has-[:checked]:text-primary has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40"
                      >
                        <input
                          type="radio"
                          name="profile-prompt"
                          value={prompt.key}
                          checked={promptKey === prompt.key}
                          onChange={() => {
                            setPromptKey(prompt.key)
                            if (formError) setFormError(null)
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
                      htmlFor="profile-prompt-answer"
                      className="font-serif text-xl leading-snug font-normal text-foreground"
                    >
                      {activePrompt.label}…
                    </FieldLabel>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {promptAnswer.length}/180
                    </span>
                  </div>
                  <Textarea
                    id="profile-prompt-answer"
                    value={promptAnswer}
                    onChange={(event) => {
                      setPromptAnswer(event.target.value)
                      if (formError) setFormError(null)
                    }}
                    maxLength={180}
                    rows={3}
                    placeholder={activePrompt.placeholder}
                    className={textareaClass}
                  />
                  <FieldDescription>Keep it under 180 characters.</FieldDescription>
                </Field>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
                >
                  {formError}
                </p>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  size="lg"
                  onClick={saveProfile}
                  disabled={isSaving}
                  className="h-11 rounded-xl px-5"
                >
                  {isSaving ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="size-4" aria-hidden="true" />
                  )}
                  {isSaving ? 'Saving…' : 'Save changes'}
                </Button>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <UserX className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif text-2xl leading-tight tracking-tight text-foreground">
                  Blocked
                </h2>
                <p className="text-sm text-muted-foreground">
                  People who cannot see you, spark you, or message you.
                </p>
              </div>
            </div>

            <div className="mt-4">
              {!blocksData && (
                <div className="h-12 animate-pulse rounded-xl bg-muted/60" aria-hidden="true" />
              )}
              {blocksData && blocked.length === 0 && (
                <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                  You have not blocked anyone. You can block or report from any profile, circle, or
                  conversation.
                </p>
              )}
              {blocked.length > 0 && (
                <ul className="space-y-2">
                  {blocked.map((person) => (
                    <li
                      key={person.userId}
                      className="flex items-center gap-3 rounded-xl border border-border bg-background/40 p-2.5"
                    >
                      <MaskAvatar avatar={person.avatar} size="sm" alt={`${person.alias}'s mask`} />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                        {person.alias}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void unblock(person.userId, person.alias)}
                        disabled={unblockingId === person.userId}
                        className="h-8 rounded-lg"
                      >
                        {unblockingId === person.userId && (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        )}
                        {unblockingId === person.userId ? 'Unblocking…' : 'Unblock'}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Your public card
            </p>
            <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-black/20">
              <div className="relative h-24">
                <Image
                  src="/images/hero-city.webp"
                  alt=""
                  fill
                  sizes="330px"
                  className="object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
              </div>
              <div className="-mt-9 px-4 pb-4">
                <MaskAvatar
                  avatar={profile.avatar}
                  size="xl"
                  alt="Your mask"
                  className="ring-4 ring-card"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-2xl leading-none tracking-tight text-foreground">
                    {profile.alias}
                  </h2>
                  <span className="rounded-full border border-border bg-background/50 px-2.5 py-1 text-xs text-muted-foreground">
                    {profile.areaLabel || 'Your area'}
                  </span>
                </div>
                {profile.bio && (
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {profile.bio}
                  </p>
                )}
                <PromptBlock
                  compact
                  className="mt-4"
                  promptKey={profile.promptKey}
                  answer={profile.promptAnswer}
                />
                <IntentChips intents={profile.intents} className="mt-4" />
              </div>
            </div>
          </div>

          <section className="rounded-3xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <MapPin className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-2xl leading-tight tracking-tight text-foreground">
                  Your corner
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{profile.areaLabel || 'Your area'}</p>
                <span className="mt-2 inline-flex rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  About 1 km of blur
                </span>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              People see your neighborhood and a distance band, never a pin. Moving your area only
              changes where new sparks find you.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-3 h-10 w-full rounded-xl"
              onClick={() => setAreaOpen(true)}
            >
              <MapPin className="size-4" aria-hidden="true" />
              Move my area
            </Button>
          </section>

          <section className="rounded-3xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="visibility-heading" className="font-serif text-2xl leading-tight tracking-tight text-foreground">
                  On the map
                </h2>
                <p id="visibility-description" className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {profile.isVisible
                    ? 'You are discoverable by people whose area is near yours.'
                    : 'You are hidden from the map. You can still browse circles and message existing matches.'}
                </p>
              </div>
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-xl',
                  profile.isVisible ? 'bg-sage/15 text-sage' : 'bg-muted text-muted-foreground'
                )}
                aria-hidden="true"
              >
                {profile.isVisible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-3.5 py-3">
              <span className="text-sm font-medium text-foreground">
                {profile.isVisible ? 'Visible on the map' : 'Hidden from the map'}
              </span>
              <Switch
                checked={profile.isVisible}
                onCheckedChange={(checked) => void handleVisibility(Boolean(checked))}
                disabled={isVisibilitySaving}
                aria-labelledby="visibility-heading"
                aria-describedby="visibility-description"
              />
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card p-5">
            <h2 className="font-serif text-2xl leading-tight tracking-tight text-foreground">
              What stays yours
            </h2>
            <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden="true" />
                Your position is rounded to a ~1 km grid before it leaves your browser.
              </li>
              <li className="flex items-start gap-2.5">
                <EyeOff className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden="true" />
                No real name, photo, or exact address is ever shown.
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden="true" />
                Sparks and notes stay private until the feeling is mutual.
              </li>
              <li className="flex items-start gap-2.5">
                <Lock className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden="true" />
                Blocking closes the door both ways, immediately.
              </li>
            </ul>
          </section>

          <section className="rounded-3xl border border-border bg-card p-5">
            <h2 className="font-serif text-2xl leading-tight tracking-tight text-foreground">
              Session
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Signing out forgets you on this device. Your mask will be waiting when you return.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void signOut()}
              disabled={isSigningOut}
              className="mt-3 h-10 w-full rounded-xl"
            >
              {isSigningOut ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="size-4" aria-hidden="true" />
              )}
              {isSigningOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </section>
        </aside>
      </div>

      <AreaDialog
        open={areaOpen}
        onOpenChange={setAreaOpen}
        current={areaCurrent}
        onSaved={handleAreaSaved}
      />
    </>
  )
}
