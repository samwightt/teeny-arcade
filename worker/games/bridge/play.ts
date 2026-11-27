import { suit } from '../trick-deck'
import { scoreContract, recordScore } from './scoring'
import type { BridgeHand } from './hand'

export function dummySeat(game: BridgeHand) {
  return (game.contract!.declarer + 2) % 4
}

export function controller(game: BridgeHand) {
  if (!game.contract || game.result) return undefined
  return game.turn === dummySeat(game) ? game.contract.declarer : game.turn
}

export function legalCards(game: BridgeHand, seat: number) {
  if (controller(game) !== seat) return []
  const hand = game.hands[game.turn]
  if (!game.trick.length) return hand
  const lead = suit(game.trick[0].card)
  const following = hand.filter((card) => suit(card) === lead)
  return following.length ? following : hand
}

export function playBridge(game: BridgeHand, seat: number, card: number) {
  if (!legalCards(game, seat).includes(card))
    throw Error('Choose a legal card from the active hand.')
  const playedBy = game.turn
  game.hands[playedBy] = game.hands[playedBy].filter((held) => held !== card)
  game.trick.push({ seat: playedBy, card })
  if (game.trick.length < 4) {
    game.turn = (playedBy + 1) % 4
    return
  }

  const lead = suit(game.trick[0].card)
  const trump = game.contract!.strain
  function weight(card: number) {
    const printed = suit(card)
    return printed === trump
      ? 13 + (card % 13)
      : printed === lead
        ? card % 13
        : -1
  }
  const winner = game.trick.reduce((best, play) =>
    weight(play.card) > weight(best.card) ? play : best,
  )
  game.taken[winner.seat % 2]++
  game.turn = winner.seat
  game.lastTrick = game.trick
  game.trick = []
  if (game.taken[0] + game.taken[1] === 13) {
    const contract = game.contract!
    const team = contract.declarer % 2
    const award = scoreContract(
      contract,
      game.taken[team],
      game.ledger.games[team] > 0,
    )
    game.result = {
      kind: 'played',
      ...award,
      ...recordScore(game.ledger, award),
    }
  }
}
