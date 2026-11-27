import type { GameId, Snapshot } from '../shared/room-protocol'
import { finished, type Game } from './games/go-fish/rules'

import type { FourGame } from './games/four/rules'

import type { HeartsGame } from './games/hearts/rules'

import { spadesFinished, type SpadesGame } from './games/spades/rules'

import { pipFinished, type PipGame } from './games/pip-rally/rules'

import type { MahjongHand } from './games/mahjong/hand'

import type { HoldemHand } from './games/holdem/hand'

import type { NertsHand } from './games/nerts/hand'

import type { BsHand } from './games/bs/hand'

import type { SpyGame } from './games/spymaster/rules'

import type { EuchreHand } from './games/euchre/hand'

import type { BridgeHand } from './games/bridge/hand'

type Member = { name: string; key: string }

export type RoomState = {
  members: Member[]
  gameId?: GameId
  game?: Game
  four?: FourGame
  hearts?: HeartsGame
  spades?: SpadesGame
  pip?: PipGame
  mahjong?: MahjongHand
  holdem?: HoldemHand
  nerts?: NertsHand
  bs?: BsHand
  spy?: SpyGame
  euchre?: EuchreHand
  bridge?: BridgeHand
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

export function roomPhase(state: RoomState): Snapshot['phase'] {
  if (state.game) return finished(state.game) ? 'finished' : 'playing'
  if (state.four) return state.four.result ? 'finished' : 'playing'
  if (state.hearts) return state.hearts.tricks === 13 ? 'finished' : 'playing'
  if (state.spades) return spadesFinished(state.spades) ? 'finished' : 'playing'
  if (state.pip) return pipFinished(state.pip) ? 'finished' : 'playing'
  if (state.mahjong) return state.mahjong.result ? 'finished' : 'playing'
  if (state.holdem) return state.holdem.result ? 'finished' : 'playing'
  if (state.nerts) return state.nerts.result ? 'finished' : 'playing'
  if (state.bs) return state.bs.winner === undefined ? 'playing' : 'finished'
  if (state.spy) return state.spy.result ? 'finished' : 'playing'
  if (state.euchre) return state.euchre.result ? 'finished' : 'playing'
  if (state.bridge) return state.bridge.result ? 'finished' : 'playing'
  return 'lobby'
}
