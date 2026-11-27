import type { BridgeMove, BridgeView } from './games/bridge'
import type { EuchreMove, EuchreView } from './games/euchre'
import type { SpyAction, SpyView } from './games/spymaster'
import type { BsAction, BsView } from './games/bs'
import type { NertsMove, NertsView } from './games/nerts'
import type { HoldemMove, HoldemView } from './games/holdem'
import type { MahjongAction, MahjongView } from './games/mahjong'
import type { Category, PipView } from './games/pip-rally'

export const gameOptions = {
  fish: { label: 'Go Fish', min: 2, max: 4 },
  four: { label: 'Four in a Row', min: 2, max: 2 },
  hearts: { label: 'Hearts', min: 4, max: 4 },
  'pip-rally': { label: 'Pip Rally', min: 2, max: 4 },
  spades: { label: 'Spades', min: 4, max: 4 },
  bridge: { label: 'Contract Bridge', min: 4, max: 4 },
  euchre: { label: 'Euchre', min: 4, max: 4 },
  spymaster: { label: 'Spymaster', min: 4, max: 4 },
  bs: { label: 'BS', min: 4, max: 4 },
  nerts: { label: 'Nerts', min: 4, max: 4 },
  holdem: { label: 'Texas Hold’em', min: 4, max: 4 },
  mahjong: { label: 'Hong Kong Mahjong', min: 4, max: 4 },
} as const

export type GameId = keyof typeof gameOptions

export function isGameId(value: unknown): value is GameId {
  return typeof value === 'string' && Object.hasOwn(gameOptions, value)
}

export function canStart(gameId: GameId, seats: number) {
  const { min, max } = gameOptions[gameId]
  return seats >= min && seats <= max
}

export type RoomAction =
  | SpyAction
  | BsAction
  | MahjongAction
  | { type: 'select'; gameId: GameId }
  | { type: 'start' }
  | { type: 'bridge-act'; move: BridgeMove }
  | { type: 'euchre-act'; move: EuchreMove }
  | { type: 'nerts-act'; round: string; sequence: number; move: NertsMove }
  | { type: 'holdem-act'; move: HoldemMove }
  | { type: 'roll'; hold: number[] }
  | { type: 'score'; category: Category }
  | { type: 'drop'; column: number }
  | { type: 'pass'; cards: number[] }
  | { type: 'play'; card: number }
  | { type: 'bid'; value: number }
  | { type: 'ask'; target: number; rank: number }

export type RoomCommand = RoomAction & { revision: number }

export type RoomMessage = Snapshot | { join: true } | { error: string }

export type Snapshot = {
  note: string
  seat: number
  names: string[]
  gameId: GameId | null
  phase: 'lobby' | 'playing' | 'finished'
  revision: number
  turn: number
  four?: { board: (number | null)[][]; result?: { winner: number | null } }
  hearts?: HeartsView
  spades?: SpadesView
  pip?: PipView
  mahjong?: MahjongView
  holdem?: HoldemView
  nerts?: NertsView
  bs?: BsView
  spy?: SpyView
  euchre?: EuchreView
  bridge?: BridgeView
  stock: number
  hand: number[]
  counts: number[]
  books: number[][]
}

export type HeartsView = {
  passing: boolean
  passed: boolean[]
  hand: number[]
  legal: number[]
  trick: { seat: number; card: number }[]
  lastTrick: { seat: number; card: number }[]
  scores: number[]
}

export type SpadesView = {
  bids: (number | null)[]
  taken: number[]
  hand: number[]
  legal: number[]
  trick: { seat: number; card: number }[]
  lastTrick: { seat: number; card: number }[]
  scores?: number[]
}
