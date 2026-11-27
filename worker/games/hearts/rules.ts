import { dealFourHands, suit } from '../trick-deck'

export type HeartsGame = {
  hands: number[][]
  passes: (number[] | null)[]
  turn: number
  trick: { seat: number; card: number }[]
  broken: boolean
  tricks: number
  scores: number[]
  lastTrick: { seat: number; card: number }[]
}

export function dealHearts(): HeartsGame {
  return {
    hands: dealFourHands(),
    passes: [null, null, null, null],
    turn: -1,
    trick: [],
    broken: false,
    tricks: 0,
    scores: [0, 0, 0, 0],
    lastTrick: [],
  }
}

export function pass(game: HeartsGame, seat: number, cards: number[]) {
  if (game.turn !== -1 || game.passes[seat])
    throw Error('Passing is closed for your seat.')
  if (
    !Array.isArray(cards) ||
    cards.length !== 3 ||
    new Set(cards).size !== 3 ||
    !cards.every((card) => game.hands[seat].includes(card))
  )
    throw Error('Choose three different cards from your hand.')

  game.passes[seat] = cards
  if (game.passes.some((cards) => cards === null)) return
  game.hands = game.hands.map((hand, i) =>
    hand
      .filter((card) => !game.passes[i]!.includes(card))
      .concat(game.passes[(i + 3) % 4]!)
      .sort((a, b) => a - b),
  )
  game.turn = game.hands.findIndex((hand) => hand.includes(0))
}

const isHeart = (card: number) => suit(card) === 2
const points = (card: number) => (isHeart(card) ? 1 : card === 49 ? 13 : 0)

export function legalHearts(game: HeartsGame, seat: number) {
  if (seat !== game.turn || game.tricks === 13) return []
  const hand = game.hands[seat]
  if (!game.trick.length) {
    if (!game.tricks) return [0]
    const otherSuits = hand.filter((card) => !isHeart(card))
    return game.broken || !otherSuits.length ? hand : otherSuits
  }
  const following = hand.filter(
    (card) => suit(card) === suit(game.trick[0].card),
  )
  if (following.length) return following
  const safe = hand.filter((card) => points(card) === 0)
  return !game.tricks && safe.length ? safe : hand
}

export function playHeart(game: HeartsGame, seat: number, card: number) {
  if (!legalHearts(game, seat).includes(card))
    throw Error('That card cannot be played.')
  game.hands[seat] = game.hands[seat].filter((held) => held !== card)
  game.trick.push({ seat, card })
  game.broken ||= isHeart(card)
  game.turn = (seat + 1) % 4
  if (game.trick.length !== 4) return
  const lead = suit(game.trick[0].card)
  const winner = game.trick.reduce((best, play) =>
    suit(play.card) === lead && play.card > best.card ? play : best,
  )
  game.turn = winner.seat
  game.scores[winner.seat] += game.trick.reduce(
    (total, play) => total + points(play.card),
    0,
  )
  game.lastTrick = game.trick
  game.trick = []
  game.tricks++
  if (game.tricks === 13 && game.scores.includes(26))
    game.scores = game.scores.map((score) => (score === 26 ? 0 : 26))
}
