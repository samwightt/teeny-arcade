export type SpyTeam = 'yellow' | 'green'
export type SpyKind = SpyTeam | 'neutral' | 'kill'
export type SpyCard = { word: string; kind: SpyKind; revealed: boolean }

export function spyTeam(seat: number): SpyTeam {
  return seat % 2 === 0 ? 'yellow' : 'green'
}

export type Clue = { word: string; number: number; remaining: number }

export type SpyResult = { winner: SpyTeam; reason: 'targets' | 'kill' }

export const spyPalette = {
  yellow: '#f9de7c',
  green: '#9fd6aa',
  blue: '#a9d0f5',
  purple: '#d6c2f3',
  coral: '#f4b1a8',
  orange: '#f2c48f',
} as const

export type TeamColor = keyof typeof spyPalette
export type TeamColors = Record<SpyTeam, TeamColor>

export type SpyAction =
  | { type: 'spy-clue'; word: string; number: number }
  | { type: 'spy-guess'; index: number }
  | { type: 'spy-end' }
  | { type: 'spy-color'; team: SpyTeam; color: TeamColor }

export type SpyView = {
  lead: boolean
  team: SpyTeam
  ownTeam: SpyTeam
  colors: TeamColors
  clue?: Clue
  canGuess: boolean
  canClue: boolean
  canColor: boolean
  canEnd: boolean
  cards: (Omit<SpyCard, 'kind'> & { kind?: SpyKind })[]
  result?: SpyResult
}
