export type HoldemMove =
  | { kind: 'fold' | 'call' }
  | { kind: 'raise'; to: number }

export type HoldemResult = {
  kind: 'fold' | 'showdown'
  payouts: number[]
  pots: { chips: number; winners: number[] }[]
  refunds: { seat: number; chips: number }[]
  revealed: (number[] | null)[]
  ranks: (string | null)[]
}

export type HoldemView = {
  hole: number[]
  board: number[]
  button: number
  turn: number
  players: { stack: number; street: number; folded: boolean; seated: boolean }[]
  pot: number
  actions?: {
    call: number
    raise?: { min: number; max: number }
    opening: boolean
  }
  result?: HoldemResult
}
