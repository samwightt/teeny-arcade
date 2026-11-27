import type {
  AuctionEntry,
  BridgeBid,
  BridgeCall,
  BridgeContract,
} from '../../../shared/games/bridge'
import type { BridgeHand } from './hand'

type BidEntry = Extract<AuctionEntry, { kind: 'bid' }>

function standingBid(auction: AuctionEntry[]) {
  let bid: BidEntry | undefined
  let multiplier: BridgeContract['multiplier'] = 1
  for (const entry of auction) {
    if (entry.kind === 'bid') {
      bid = entry
      multiplier = 1
    } else if (entry.kind === 'double') multiplier = 2
    else if (entry.kind === 'redouble') multiplier = 4
  }
  return { bid, multiplier }
}

function bidRank(bid: BridgeBid) {
  return (bid.level - 1) * 5 + bid.strain
}

export function auctionOptions(game: BridgeHand, seat: number) {
  if (game.result || game.contract || seat !== game.turn) return undefined
  const { bid, multiplier } = standingBid(game.auction)
  return {
    minimum: bid ? bidRank(bid) + 1 : 0,
    double: Boolean(bid && multiplier === 1 && bid.seat % 2 !== seat % 2),
    redouble: Boolean(bid && multiplier === 2 && bid.seat % 2 === seat % 2),
  }
}

export function makeCall(game: BridgeHand, seat: number, call: BridgeCall) {
  const options = auctionOptions(game, seat)
  if (!options) throw Error('Wait for your auction turn.')
  switch (call?.kind) {
    case 'bid':
      if (
        !Number.isInteger(call.level) ||
        call.level < 1 ||
        call.level > 7 ||
        !Number.isInteger(call.strain) ||
        call.strain < 0 ||
        call.strain > 4 ||
        bidRank(call) < options.minimum
      )
        throw Error('Choose a higher contract.')
      game.auction.push({
        kind: 'bid',
        seat,
        level: call.level,
        strain: call.strain,
      })
      break
    case 'double':
    case 'redouble':
      if (!options[call.kind]) throw Error('That call is unavailable.')
      game.auction.push({ kind: call.kind, seat })
      break
    case 'pass':
      game.auction.push({ kind: 'pass', seat })
      break
    default:
      throw Error('Choose a legal call.')
  }
  game.turn = (seat + 1) % 4
  if (
    game.auction.length < 4 ||
    game.auction.slice(-3).some((entry) => entry.kind !== 'pass')
  )
    return
  const { bid, multiplier } = standingBid(game.auction)
  if (!bid) {
    game.result = { kind: 'passed' }
    return
  }
  const declared = game.auction.find(
    (entry) =>
      entry.kind === 'bid' &&
      entry.strain === bid.strain &&
      entry.seat % 2 === bid.seat % 2,
  )!
  game.contract = {
    level: bid.level,
    strain: bid.strain,
    declarer: declared.seat,
    multiplier,
  }
  game.turn = (declared.seat + 1) % 4
}
