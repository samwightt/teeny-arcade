export type BridgeBid = { level: number; strain: number }
export type BridgeContract = BridgeBid & {
  declarer: number
  multiplier: 1 | 2 | 4
}

export type RubberLedger = {
  below: number[]
  games: number[]
  totals: number[]
}
export type BridgeAward = {
  team: number
  below: number
  above: number
  difference: number
}
export type BridgeResult =
  | { kind: 'passed' }
  | (BridgeAward & {
      kind: 'played'
      gameWon?: number
      rubberBonus: number
      winners: number[]
    })

export type BridgeCall =
  | { kind: 'pass' | 'double' | 'redouble' }
  | ({ kind: 'bid' } & BridgeBid)
export type AuctionEntry = BridgeCall & { seat: number }
export type BridgePlay = { seat: number; card: number }

export type BridgeMove =
  | { kind: 'call'; call: BridgeCall }
  | { kind: 'play'; card: number }
export type AuctionOptions = {
  minimum: number
  double: boolean
  redouble: boolean
}

export type BridgeView = {
  seat: number
  hand: number[]
  turn: number
  dealer: number
  auction: AuctionEntry[]
  bidding?: AuctionOptions
  contract?: BridgeContract
  legal: number[]
  controller?: number
  dummy?: { seat: number; hand: number[] }
  trick: BridgePlay[]
  lastTrick: BridgePlay[]
  taken: number[]
  ledger: RubberLedger
  result?: BridgeResult
}
