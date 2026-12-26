import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Brand } from '@/components/brand'
import { buttonVariants } from '@/components/ui/button'

const LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#circles', label: 'Circles' },
  { href: '#privacy', label: 'Privacy' },
]

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Brand href="/" />
        <nav aria-label="Landing" className="hidden items-center gap-7 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/sign-in"
            className="rounded-full px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className={buttonVariants({
              size: 'sm',
              className: 'h-9 rounded-full px-4 text-sm',
            })}
          >
            <span className="hidden sm:inline">Find your corner</span>
            <span className="sm:hidden">Join</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  )
}
