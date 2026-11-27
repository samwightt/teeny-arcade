export type BsResponse = 'pass' | 'challenge'
export type BsReveal = {
  cards: number[]
  challenger: number
  declarer: number
  pickup: number
  truthful: boolean
}

export type BsAction =
  | { type: 'bs-declare'; cards: number[] }
  | { type: 'bs-respond'; id: string; choice: BsResponse }

export type BsView = {
  hand: number[]
  counts: number[]
  turn: number
  rank: number
  pileCount: number
  play?: { id: string; seat: number; rank: number; count: number }
  reveal?: BsReveal
  winner?: number
  canDeclare: boolean
  canRespond: boolean
}
