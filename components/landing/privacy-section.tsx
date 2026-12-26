import { Lock } from 'lucide-react'

const LEDGER = [
  { label: 'Your legal name', value: 'Never asked for.' },
  { label: 'Your photos', value: 'Not part of Moth.' },
  { label: 'Your exact location', value: 'Rounded to ~1 km, in your browser and on our server.' },
  { label: 'Your email', value: 'Used to sign in. Never on your profile.' },
  { label: 'Your spark & note', value: 'Sealed until the feeling is mutual.' },
  { label: 'Your address on the map', value: 'A neighborhood and a distance band. Never a pin.' },
] as const

export function PrivacySection() {
  return (
    <section id="privacy" className="scroll-mt-24 border-y border-border/70 bg-card/35">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="max-w-xl">
          <span className="inline-flex size-11 items-center justify-center rounded-full border border-sage/25 bg-sage/10 text-sage">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-sage">
            Private by posture
          </p>
          <h2 className="mt-3 font-serif text-4xl leading-[1.03] tracking-tight text-foreground sm:text-5xl">
            This is what
            <br />
            <em className="text-sage">stays yours.</em>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Most apps ask you to trust them with everything, then blur the details. We built the
            blur into the architecture: what we never collect cannot be leaked, sold, or shown to
            a stranger on a map.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Blocking closes the door both ways, immediately. Reporting sends a note to a small
            human team, never to the person you reported.
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              The ledger
            </p>
            <span className="rounded-full border border-sage/25 bg-sage/10 px-2.5 py-1 text-xs font-medium text-sage">
              By design
            </span>
          </div>
          <dl>
            {LEDGER.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4 border-b border-border py-4"
              >
                <dt className="text-sm font-medium text-foreground">{row.label}</dt>
                <dd className="text-sm leading-relaxed text-muted-foreground">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Map tiles are served by CARTO and OpenStreetMap at neighborhood zoom. Moth never sends
            them your exact position.
          </p>
        </div>
      </div>
    </section>
  )
}
