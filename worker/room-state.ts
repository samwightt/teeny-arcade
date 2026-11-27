import type { GameId } from '../shared/room-protocol'
import type { Game } from './games/go-fish/rules'

type Member = { name: string; key: string }

export type RoomState = {
  members: Member[]
  gameId?: GameId
  game?: Game
  revision?: number
  note?: string
}

export function readRoomState(data: string): RoomState {
  const { selected, ...state } = JSON.parse(data) as RoomState & {
    selected?: boolean
  }
  if (selected === true) state.gameId ??= 'fish'
  return state
}
