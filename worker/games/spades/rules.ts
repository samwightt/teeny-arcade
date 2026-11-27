import { dealFourHands, suit } from '../trick-deck'

export type SpadesGame = {
  hands: number[][]
  bids: (number | null)[]
  turn: number
  trick: { seat: number; card: number }[]
  lastTrick: { seat: number; card: number }[]
  taken: number[]
  broken: boolean
}

export function dealSpades(): SpadesGame {
  return {
    hands: dealFourHands(),
    bids: [null, null, null, null],
    turn: 0,
    trick: [],
    lastTrick: [],
    taken: [0, 0, 0, 0],
    broken: false,
  }
}

export function bid(game: SpadesGame, seat: number, value: number) {
  if (seat !== game.turn || game.bids[seat] !== null)
    throw Error('You cannot bid now.')
  if (!Number.isInteger(value) || value < 0 || value > 13)
    throw Error('Bid from zero to 13.')
  game.bids[seat] = value
  game.turn = (seat + 1) % 4
}

export function contracts(game: SpadesGame) {
  return [0, 1].map(
    (team) => (game.bids[team] ?? 0) + (game.bids[team + 2] ?? 0),
  )
}

const isSpade = (card: number) => suit(card) === 3

export function legalSpades(game: SpadesGame, seat: number) {
  if (seat !== game.turn || game.bids.includes(null)) return []
  const hand = game.hands[seat]
  if (!game.trick.length) {
    const otherSuits = hand.filter((card) => !isSpade(card))
    return game.broken || !otherSuits.length ? hand : otherSuits
  }
  const following = hand.filter(
    (card) => suit(card) === suit(game.trick[0].card),
  )
  return following.length ? following : hand
}

export function playSpade(game: SpadesGame, seat: number, card: number) {
  if (!legalSpades(game, seat).includes(card))
    throw Error('That card cannot be played.')
  game.hands[seat] = game.hands[seat].filter((held) => held !== card)
  game.trick.push({ seat, card })
  game.broken ||= isSpade(card)
  game.turn = (seat + 1) % 4
  if (game.trick.length !== 4) return
  const lead = suit(game.trick[0].card)
  const winner = game.trick.reduce((best, play) =>
    (isSpade(play.card) || suit(play.card) === lead) && play.card > best.card
      ? play
      : best,
  )
  game.turn = winner.seat
  game.taken[winner.seat]++
  game.lastTrick = game.trick
  game.trick = []
}

export function spadesScore(game: SpadesGame) {
  return contracts(game).map((contract, team) => {
    let tricks = 0
    let nil = 0
    for (const seat of [team, team + 2]) {
      if (game.bids[seat] === 0) nil += game.taken[seat] === 0 ? 100 : -100
      else tricks += game.taken[seat]
    }
    return (
      nil +
      (tricks >= contract ? 10 * contract + tricks - contract : -10 * contract)
    )
  })
}

export function spadesFinished(game: SpadesGame) {
  return game.taken.reduce((total, count) => total + count, 0) === 13
}
