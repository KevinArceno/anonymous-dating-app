import Image from 'next/image'
import { ShieldCheck } from 'lucide-react'
import { Brand } from '@/components/brand'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-background">
      <div className="absolute inset-0" aria-hidden="true">
        <Image
          src="/images/hero-city.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-background/70" />
      </div>
      <div className="relative z-10 flex min-h-dvh flex-col">
        <header className="flex items-center justify-between px-5 py-6 sm:px-10">
          <Brand href="/" />
          <span className="hidden items-center gap-2 text-sm text-muted-foreground sm:inline-flex">
            <ShieldCheck className="size-4 text-sage" aria-hidden="true" />
            Neighborhoods, not addresses.
          </span>
        </header>
        <main className="flex flex-1 items-center justify-center px-5 pb-16 sm:px-10">
          {children}
        </main>
      </div>
    </div>
  )
}
