import { Feather, MapPin, Sparkles } from 'lucide-react'

const STEPS = [
  {
    number: '01',
    icon: Feather,
    title: 'Choose a mask.',
    copy: 'An alias and an illustrated mask. No profile photo, no legal name, no résumé of your greatest achievements.',
  },
  {
    number: '02',
    icon: MapPin,
    title: 'Find your corner.',
    copy: 'Pick a neighborhood and see circles and approximate people nearby. Your pin is blurred to about a kilometer, on the map and in the database.',
  },
  {
    number: '03',
    icon: Sparkles,
    title: 'Send a spark.',
    copy: 'One quiet signal, with an optional note. It stays private until the other person sends one back — then a conversation opens with both notes already on the table.',
  },
] as const

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 border-t border-border/70">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            How it works
          </p>
          <h2 className="mt-3 font-serif text-4xl leading-[1.03] tracking-tight text-foreground sm:text-5xl">
            Three quiet steps to
            <br />
            <em className="text-primary">somebody nearby.</em>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            No endless swiping, no performance of a highlight reel. Moth is built for the slower,
            more honest version of meeting someone.
          </p>
        </div>

        <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-6 lg:gap-10">
          {STEPS.map((step) => (
            <li
              key={step.number}
              className="flex flex-col border-t border-border pt-6"
            >
              <div className="flex items-center justify-between">
                <span className="font-serif text-4xl leading-none text-primary/80">
                  {step.number}
                </span>
                <span className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-primary">
                  <step.icon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-5 font-serif text-2xl leading-tight tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.copy}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
