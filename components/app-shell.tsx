'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import useSWR from 'swr'
import { EyeOff, Map as MapIcon, Sparkles, UserRound, UsersRound } from 'lucide-react'
import { fetcher } from '@/lib/api'
import type { ConversationsResponse } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Brand } from '@/components/brand'
import { MaskAvatar } from '@/components/mask-avatar'

export type AppViewer = {
  userId: string
  alias: string
  avatar: string
  areaLabel: string
  isVisible: boolean
}

const NAV = [
  { href: '/map', label: 'Map', icon: MapIcon },
  { href: '/circles', label: 'Circles', icon: UsersRound },
  { href: '/sparks', label: 'Sparks', icon: Sparkles },
] as const

export function AppShell({
  viewer,
  children,
}: {
  viewer: AppViewer
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const isMap = pathname === '/map' || pathname.startsWith('/map/')
  const onYou = pathname === '/you' || pathname.startsWith('/you/')
  const { data } = useSWR<ConversationsResponse>('/api/conversations', fetcher, {
    refreshInterval: pathname.startsWith('/sparks') ? 5000 : 30000,
    revalidateOnFocus: true,
  })
  const unreadTotal = data?.matches.reduce((sum, match) => sum + match.unreadCount, 0) ?? 0

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Brand href="/map" markClassName="size-8" wordmarkClassName="text-2xl" />
            <nav
              aria-label="Main"
              className="hidden items-center gap-1 rounded-full border border-border bg-card/60 p-1 md:flex"
            >
              {NAV.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {item.label}
                    {item.href === '/sparks' && unreadTotal > 0 && (
                      <span
                        className={cn(
                          'ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums',
                          active
                            ? 'bg-primary-foreground text-primary'
                            : 'bg-primary text-primary-foreground'
                        )}
                      >
                        {unreadTotal}
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>
          </div>

          <Link
            href="/you"
            aria-current={onYou ? 'page' : undefined}
            aria-label={`You — ${viewer.alias}${viewer.isVisible ? '' : ', hidden from the map'}`}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border py-1.5 pr-3 pl-1.5 text-sm transition-colors',
              onYou
                ? 'border-primary/50 bg-primary/10 text-foreground'
                : 'border-border bg-card/60 text-muted-foreground hover:text-foreground'
            )}
          >
            <MaskAvatar avatar={viewer.avatar} size="sm" alt="" />
            <span className="hidden max-w-28 truncate font-medium sm:inline">{viewer.alias}</span>
            {!viewer.isVisible && (
              <>
                <EyeOff className="size-3.5" aria-hidden="true" />
                <span className="sr-only">Hidden from the map</span>
              </>
            )}
            <span className="sr-only sm:hidden">You</span>
          </Link>
        </div>
      </header>

      <main
        className={cn(
          isMap
            ? 'h-[calc(100dvh-4rem-4.25rem)] w-full overflow-hidden md:h-[calc(100dvh-4rem)]'
            : 'mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6 md:pb-12'
        )}
      >
        {children}
      </main>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid h-[4.25rem] max-w-md grid-cols-4 px-2">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <span className="relative">
                  <Icon className="size-5" aria-hidden="true" />
                  {item.href === '/sparks' && unreadTotal > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground tabular-nums">
                      {unreadTotal}
                    </span>
                  )}
                </span>
                {item.label}
              </Link>
            )
          })}
          <Link
            href="/you"
            aria-current={onYou ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
              onYou ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <UserRound className="size-5" aria-hidden="true" />
            You
          </Link>
        </div>
      </nav>
    </div>
  )
}
