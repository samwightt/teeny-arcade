export type NertsResult = {
  caller: number | null
  scores: number[]
  winners: number[]
}

export type StuckVote = 'rotate' | 'end'

export type NertsMove =
  | { kind: 'stock' }
  | { kind: 'play'; card: number; destination: string }
  | { kind: 'call' }
  | { kind: 'vote'; vote: StuckVote }

export type NertsView = {
  round: string
  sequence: number
  nertsTop?: number
  wasteTop?: number
  stockCount: number
  work: number[][]
  foundations: { top: number; count: number }[]
  options: { card: number; targets: string[] }[]
  players: { remaining: number; total: number }[]
  votes: (StuckVote | null)[]
  result?: NertsResult
}
