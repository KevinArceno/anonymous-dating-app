import type { Metadata } from 'next'
import { CirclesView } from '@/components/circles/circles-view'

export const metadata: Metadata = {
  title: 'Circles',
  description: 'Small local gatherings for people who would rather meet through something real.',
}

export default function CirclesPage() {
  return <CirclesView />
}
