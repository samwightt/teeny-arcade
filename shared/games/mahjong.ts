// Tiles 0–26 are three nine-rank suits. Winds and dragons are 27–33.
export type Meld = {
  kind: 'chow' | 'pung' | 'kong'
  tiles: number[]
  from?: number
}

export function isChowStart(tile: number) {
  return tile >= 0 && tile < 27 && tile % 9 <= 6
}

export const winds = ['East', 'South', 'West', 'North'] as const

export type MahjongScore = {
  fan: number
  patterns: { label: string; fan: number }[]
}
export type WinMethod = 'draw' | 'discard' | 'rob'

export type Claim = { id: string; tiles: number[] }

export type MahjongResult =
  | { kind: 'draw' }
  | {
      kind: 'win'
      winner: number
      from?: number
      method: WinMethod
      hand: number[]
      score: MahjongScore
      payments: number[]
    }

export type MahjongAction =
  | { type: 'mahjong-discard'; tile: number }
  | { type: 'mahjong-win' }
  | { type: 'mahjong-kong'; tile: number }
  | { type: 'mahjong-claim'; offer: string; choice: string }

export type MahjongView = {
  hand: number[]
  counts: number[]
  remaining: number
  dealer: number
  roundWind: number
  totals: number[]
  discardable: number[]
  turn: number
  discards: number[][]
  melds: Meld[][]
  canWin: boolean
  kongs: number[]
  claims: Claim[]
  offer?: { id: string; from: number; tile: number; kong?: string }
  result?: MahjongResult
}
