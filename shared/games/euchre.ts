export type EuchrePlay = { seat: number; card: number }

export type EuchreResult = {
  team: number
  points: number
  matchWinner?: number
}

export type EuchrePhase = 'offer' | 'name' | 'discard' | 'play' | 'finished'
export type EuchreMove =
  | { kind: 'pass' }
  | { kind: 'trump'; suit: number; alone: boolean }
  | { kind: 'discard' | 'play'; card: number }

export type EuchreView = {
  hand: number[]
  up: number
  turn: number
  dealer: number
  phase: EuchrePhase
  trump?: number
  maker?: number
  alone?: number
  legal: number[]
  suits: number[]
  canPass: boolean
  taken: number[]
  points: number[]
  trick: EuchrePlay[]
  lastTrick: EuchrePlay[]
  result?: EuchreResult
}
