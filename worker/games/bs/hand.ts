import type { BsResponse, BsReveal, BsView } from '../../../shared/games/bs'
import { dealFourHands } from '../trick-deck'

type Play = { id: string; cards: number[]; passed: number[] }

export type BsHand = {
  hands: number[][]
  turn: number
  rank: number
  pile: number[]
  play?: Play
  reveal?: BsReveal
  winner?: number
}

export function dealBs(): BsHand {
  return { hands: dealFourHands(), turn: 0, rank: 1, pile: [] }
}

export function declare(game: BsHand, seat: number, cards: number[]) {
  if (seat !== game.turn || game.play || game.winner !== undefined)
    throw Error('Wait for your turn.')
  const hand = game.hands[seat]
  if (
    !Array.isArray(cards) ||
    cards.length < 1 ||
    cards.length > 4 ||
    new Set(cards).size !== cards.length ||
    !cards.every((card) => hand.includes(card))
  )
    throw Error('Choose one to four cards from your hand.')
  game.hands[seat] = hand.filter((card) => !cards.includes(card))
  game.pile.push(...cards)
  game.reveal = undefined
  game.play = { id: crypto.randomUUID(), cards, passed: [] }
}

export function bsView(game: BsHand, seat: number): BsView {
  const play = game.play
  return {
    hand: game.hands[seat],
    reveal: game.reveal,
    winner: game.winner,
    canDeclare: game.turn === seat && !play && game.winner === undefined,
    counts: game.hands.map((hand) => hand.length),
    canRespond: canRespond(game, seat),
    turn: game.turn,
    rank: game.rank,
    pileCount: game.pile.length,
    play: play && {
      id: play.id,
      seat: game.turn,
      rank: game.rank,
      count: play.cards.length,
    },
  }
}

function canRespond(game: BsHand, seat: number) {
  return Boolean(
    game.play && seat !== game.turn && !game.play.passed.includes(seat),
  )
}

export function respond(
  game: BsHand,
  seat: number,
  id: string,
  choice: BsResponse,
) {
  if (
    !canRespond(game, seat) ||
    game.play!.id !== id ||
    (choice !== 'pass' && choice !== 'challenge')
  )
    throw Error('That declaration is no longer open.')
  if (choice === 'challenge') {
    const { cards } = game.play!
    const truthful = cards.every(
      (card) => (((card % 13) + 1) % 13) + 1 === game.rank,
    )
    const pickup = truthful ? seat : game.turn
    game.reveal = {
      cards,
      challenger: seat,
      declarer: game.turn,
      truthful,
      pickup,
    }
    game.hands[pickup].push(...game.pile)
    game.pile = []
    advance(game)
    return
  }
  game.play!.passed.push(seat)
  if (game.play!.passed.length === 3) advance(game)
}

function advance(game: BsHand) {
  game.play = undefined
  if (!game.hands[game.turn].length) {
    game.winner = game.turn
    return
  }
  game.turn = (game.turn + 1) % 4
  game.rank = (game.rank % 13) + 1
}
