import type { Metadata } from 'next'
import { parseId } from '@/lib/validation'
import { SparksView } from '@/components/sparks/sparks-view'

export const metadata: Metadata = {
  title: 'Sparks',
  description: 'Mutual sparks and quiet conversations.',
}

export default async function SparksPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string | string[] }>
}) {
  const params = await searchParams
  const raw = Array.isArray(params.c) ? params.c[0] : params.c
  return <SparksView initialConversationId={parseId(raw)} />
}
