import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'

export function ClosingCta() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.09]"
          style={{
            backgroundImage:
              'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-foreground/70">
            Chicago is awake
          </p>
          <h2 className="mt-4 font-serif text-4xl leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
            Come out of hiding. <em>A little.</em>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-primary-foreground/80">
            Make a mask, pick your corner, and see who is already gathering nearby. It takes less
            time than deciding what to wear.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/sign-up"
              className={buttonVariants({
                size: 'lg',
                className:
                  'h-12 w-full rounded-xl bg-background px-6 text-base text-foreground hover:bg-background/90 sm:w-auto',
              })}
            >
              Find your corner
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/sign-in"
              className="rounded-full px-4 py-2 text-sm font-medium text-primary-foreground underline decoration-primary-foreground/40 underline-offset-4 transition-colors hover:decoration-primary-foreground"
            >
              I already have a key
            </Link>
          </div>
          <p className="mt-5 text-xs text-primary-foreground/70">
            Free to join · 18+ · Chicago first, more cities when it feels right
          </p>
        </div>
      </div>
    </section>
  )
}
