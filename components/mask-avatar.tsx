import Image from 'next/image'
import { getAvatar } from '@/lib/constants'
import { cn } from '@/lib/utils'

const AVATAR_SIZES = {
  xs: 'size-6',
  sm: 'size-8',
  md: 'size-10',
  lg: 'size-14',
  xl: 'size-20',
  '2xl': 'size-28',
} as const

export type AvatarSize = keyof typeof AVATAR_SIZES

export function MaskAvatar({
  avatar,
  alt,
  size = 'md',
  className,
  ring = true,
}: {
  avatar: string
  alt?: string
  size?: AvatarSize
  className?: string
  ring?: boolean
}) {
  const meta = getAvatar(avatar)
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 overflow-hidden rounded-full bg-muted',
        ring && 'ring-1 ring-foreground/15',
        AVATAR_SIZES[size],
        className
      )}
    >
      <Image
        src={meta.src}
        alt={alt ?? `${meta.label} mask`}
        fill
        sizes="160px"
        className="object-cover"
      />
    </span>
  )
}

export function AvatarStack({
  members,
  max = 4,
  size = 'sm',
  className,
}: {
  members: Array<{ userId: string; alias: string; avatar: string }>
  max?: number
  size?: AvatarSize
  className?: string
}) {
  const visible = members.slice(0, max)
  const extra = members.length - visible.length
  if (visible.length === 0) return null
  return (
    <div className={cn('flex items-center', className)}>
      <div className="flex -space-x-2">
        {visible.map((member) => (
          <MaskAvatar
            key={member.userId}
            avatar={member.avatar}
            alt={`${member.alias}'s mask`}
            size={size}
            className="ring-2 ring-card"
          />
        ))}
      </div>
      {extra > 0 && (
        <span className="ml-2 text-xs font-medium text-muted-foreground">+{extra}</span>
      )}
    </div>
  )
}
