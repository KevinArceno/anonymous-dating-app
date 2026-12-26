import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react'

const CIRCLES = [
  {
    name: 'Slow Mornings',
    interest: 'Food & cafés',
    tagline: 'Café tables, open notebooks, and nowhere urgent to be.',
    meeting: 'Saturday mornings',
    area: 'Wicker Park',
    cover: '/images/circles/slow-mornings.webp',
    accent: 'border-sage/30 bg-sage/15 text-sage',
  },
  {
    name: 'Golden Hour Walkers',
    interest: 'Outdoors',
    tagline: 'Slow loops through the neighborhood while the light is good.',
    meeting: 'Sundays around 5pm',
    area: 'Logan Square',
    cover: '/images/circles/golden-hour.webp',
    accent: 'border-primary/30 bg-primary/15 text-primary',
  },
  {
    name: 'Night Owls Cinema',
    interest: 'Film',
    tagline: 'Late screenings for people who stay through the credits.',
    meeting: 'Every other Thursday',
    area: 'Lakeview',
    cover: '/images/circles/night-owls.webp',
    accent: 'border-dusk/30 bg-dusk/15 text-dusk',
  },
] as const

export function CirclesPreview() {
  return (
    <section id="circles" className="scroll-mt-24">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Gatherings
            </p>
            <h2 className="mt-3 font-serif text-4xl leading-[1.03] tracking-tight text-foreground sm:text-5xl">
              Meet through
              <br />
              <em className="text-primary">something real.</em>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Circles are small local gatherings, not group chats. A walk, a late film, a long
              dinner. Join one, or start the gathering you wish already existed.
            </p>
          </div>
          <Link
            href="/sign-up"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-foreground underline decoration-primary/60 underline-offset-4 transition-colors hover:text-primary"
          >
            Browse every circle
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {CIRCLES.map((circle) => (
            <Link
              key={circle.name}
              href="/sign-up"
              className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card/70 transition-colors hover:border-foreground/20"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={circle.cover}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 420px"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
                <span
                  className={`absolute top-3 left-3 rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur ${circle.accent}`}
                >
                  {circle.interest}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif text-2xl leading-tight tracking-tight text-foreground transition-colors group-hover:text-primary">
                  {circle.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {circle.tagline}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
                    {circle.meeting}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                    {circle.area}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
