const ADJECTIVES = [
  'Quiet',
  'Amber',
  'Velvet',
  'Late',
  'Soft',
  'Wandering',
  'Moonlit',
  'Paper',
  'Hushed',
  'Golden',
  'Slow',
  'Tidal',
  'Afterhours',
  'Honey',
  'Dusk',
  'Wren',
]

const NOUNS = [
  'Moth',
  'Lantern',
  'Comet',
  'Fox',
  'Ember',
  'Tide',
  'Wren',
  'Echo',
  'Mirage',
  'Finch',
  'Orchid',
  'Kite',
  'Harbor',
  'Fable',
  'Sparrow',
  'Signal',
]

export function generateAlias(): string {
  const adjective = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)]
  return `${adjective} ${noun}`
}
