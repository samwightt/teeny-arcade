export type GameId = 'fish'

export type RoomAction =
  | { type: 'select'; gameId: GameId }
  | { type: 'start' }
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
  stock: number
  hand: number[]
  counts: number[]
  books: number[][]
}
