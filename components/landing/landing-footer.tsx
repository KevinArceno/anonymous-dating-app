import Link from 'next/link'
import { Brand } from '@/components/brand'

export function LandingFooter() {
  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div>
            <Brand href="/" markClassName="size-8" wordmarkClassName="text-2xl" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Anonymous dating for your corner of the city. Built for the quietly curious.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <a href="#how-it-works" className="text-muted-foreground transition-colors hover:text-foreground">
              How it works
            </a>
            <a href="#circles" className="text-muted-foreground transition-colors hover:text-foreground">
              Circles
            </a>
            <a href="#privacy" className="text-muted-foreground transition-colors hover:text-foreground">
              Privacy
            </a>
            <Link href="/sign-in" className="text-muted-foreground transition-colors hover:text-foreground">
              Sign in
            </Link>
            <Link href="/sign-up" className="text-foreground transition-colors hover:text-primary">
              Create a mask
            </Link>
          </nav>
        </div>
        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-border pt-5 text-xs text-muted-foreground sm:flex-row">
          <p>© 2026 Moth. Be kind, stay curious.</p>
          <p>
            Map data © OpenStreetMap contributors · Tiles © CARTO · Rounded to ~1 km, always.
          </p>
        </div>
      </div>
    </footer>
  )
}
