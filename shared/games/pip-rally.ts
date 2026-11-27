export const upperLabels = {
  ones: 'Ones',
  twos: 'Twos',
  threes: 'Threes',
  fours: 'Fours',
  fives: 'Fives',
  sixes: 'Sixes',
} as const

export const categoryLabels = {
  ...upperLabels,
  triple: 'Three of a kind',
  quadruple: 'Four of a kind',
  house: 'Full house',
  shortRun: 'Four-die run',
  longRun: 'Five-die run',
  fiveKind: 'Five of a kind',
  open: 'Open total',
} as const

export type Category = keyof typeof categoryLabels
export type ScoreCard = {
  scores: Partial<Record<Category, number>>
  repeatBonus: number
}

export type PipView = {
  dice: number[]
  rolls: number
  cards: (ScoreCard & { upper: number; upperBonus: number; total: number })[]
  previews: Partial<Record<Category, number>>
}
