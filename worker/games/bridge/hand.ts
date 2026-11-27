import type {
  AuctionEntry,
  BridgeContract,
  BridgeMove,
  BridgePlay,
  BridgeResult,
  BridgeView,
  RubberLedger,
} from '../../../shared/games/bridge'
import { auctionOptions, makeCall } from './auction'
import { controller, dummySeat, legalCards, playBridge } from './play'
import { dealFourHands } from '../trick-deck'

export type BridgeHand = {
  hands: number[][]
  dealer: number
  turn: number
  auction: AuctionEntry[]
  contract?: BridgeContract
  result?: BridgeResult
  trick: BridgePlay[]
  lastTrick: BridgePlay[]
  taken: number[]
  ledger: RubberLedger
}

export function dealBridge(previous?: BridgeHand): BridgeHand {
  const dealer = previous ? (previous.dealer + 1) % 4 : 0
  const finished =
    previous?.result?.kind === 'played' && previous.result.rubberBonus > 0
  const ledger =
    previous && !finished
      ? {
          below: [...previous.ledger.below],
          games: [...previous.ledger.games],
          totals: [...previous.ledger.totals],
        }
      : { below: [0, 0], games: [0, 0], totals: [0, 0] }
  return {
    hands: dealFourHands(),
    dealer,
    turn: dealer,
    auction: [],
    trick: [],
    lastTrick: [],
    taken: [0, 0],
    ledger,
  }
}

export function bridgeView(game: BridgeHand, seat: number): BridgeView {
  const dummy =
    game.contract && (game.trick.length || game.lastTrick.length)
      ? dummySeat(game)
      : undefined
  return {
    seat,
    hand: game.hands[seat],
    turn: game.turn,
    dealer: game.dealer,
    auction: game.auction,
    bidding: auctionOptions(game, seat),
    contract: game.contract,
    trick: game.trick,
    lastTrick: game.lastTrick,
    taken: game.taken,
    ledger: game.ledger,
    result: game.result,
    legal: legalCards(game, seat),
    controller: controller(game),
    dummy:
      dummy === undefined
        ? undefined
        : { seat: dummy, hand: game.hands[dummy] },
  }
}

export { makeCall } from './auction'

export { playBridge } from './play'

export function actBridge(game: BridgeHand, seat: number, move: BridgeMove) {
  switch (move?.kind) {
    case 'call':
      return makeCall(game, seat, move.call)
    case 'play':
      return playBridge(game, seat, move.card)
    default:
      throw Error('Choose a Bridge action.')
  }
}
