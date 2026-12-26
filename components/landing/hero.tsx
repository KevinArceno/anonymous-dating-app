import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, EyeOff, MapPin, ShieldCheck, Sparkles } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-map-grid bg-map-grid-fade opacity-70"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pt-14 pb-24 sm:px-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12 lg:pt-20 lg:pb-28">
        <div className="max-w-2xl">
          <p
            className="animate-rise inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-sm font-medium text-primary"
          >
            <span className="animate-breathe size-2 rounded-full bg-primary" aria-hidden="true" />
            Now gathering in Chicago
          </p>

          <h1
            className="animate-rise mt-6 font-serif text-[2.9rem] leading-[0.96] tracking-tight text-foreground sm:text-6xl lg:text-7xl"
            style={{ animationDelay: '80ms' }}
          >
            Drawn <em className="text-primary">closer</em>,
            <span className="block">without giving</span>
            <span className="block">yourself away.</span>
          </h1>

          <p
            className="animate-rise mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            style={{ animationDelay: '160ms' }}
          >
            Moth is anonymous dating for your corner of the city. Meet through small local circles
            and quiet sparks — with your exact location never on the table.
          </p>

          <div
            className="animate-rise mt-8 flex flex-col gap-3 sm:flex-row"
            style={{ animationDelay: '240ms' }}
          >
            <Link
              href="/sign-up"
              className={buttonVariants({
                size: 'lg',
                className: 'h-12 w-full rounded-xl px-6 text-base sm:w-auto',
              })}
            >
              Find your corner
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/sign-in"
              className={buttonVariants({
                variant: 'outline',
                size: 'lg',
                className:
                  'h-12 w-full rounded-xl border-border bg-background/40 px-6 text-base sm:w-auto',
              })}
            >
              I already have a key
            </Link>
          </div>

          <ul
            className="animate-rise mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-muted-foreground"
            style={{ animationDelay: '320ms' }}
          >
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-sage" aria-hidden="true" />
              No real name
            </li>
            <li className="flex items-center gap-2">
              <EyeOff className="size-4 text-sage" aria-hidden="true" />
              ~1 km of blur
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="size-4 text-sage" aria-hidden="true" />
              Private until mutual
            </li>
          </ul>
        </div>

        <div className="animate-rise relative" style={{ animationDelay: '180ms' }}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-border bg-card shadow-2xl shadow-black/50">
            <Image
              src="/images/hero-city.webp"
              alt="A Chicago neighborhood at blue hour, brick buildings glowing with warm amber windows."
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 560px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-background/10" />
            <div className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-medium text-foreground backdrop-blur">
              <span className="size-1.5 rounded-full bg-sage" aria-hidden="true" />
              Chicago, blue hour
            </div>
          </div>

          <div className="absolute -bottom-6 left-4 right-4 rounded-2xl border border-border bg-background/92 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl sm:left-6 sm:right-auto sm:w-[310px]">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  What they see
                </p>
                <p className="mt-1 font-serif text-2xl leading-tight tracking-tight text-foreground">
                  Wicker Park, not your street.
                </p>
              </div>
            </div>
            <p className="mt-3 flex items-start gap-2 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-sage" aria-hidden="true" />
              Rounded to a roughly one-kilometer grid before it ever leaves your browser.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
