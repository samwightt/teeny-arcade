import type {
  EuchreMove,
  EuchrePhase,
  EuchrePlay,
  EuchreResult,
  EuchreView,
} from '../../../shared/games/euchre'
import { follows, trickWinner } from './tricks'
import { shuffledDeck, suit } from '../trick-deck'

export type EuchreHand = {
  hands: number[][]
  up: number
  turn: number
  dealer: number
  phase: EuchrePhase
  trump?: number
  maker?: number
  alone?: number
  trick: EuchrePlay[]
  lastTrick: EuchrePlay[]
  taken: number[]
  points: number[]
  result?: EuchreResult
}

export function dealEuchre(previous?: EuchreHand): EuchreHand {
  const dealer = previous ? (previous.dealer + 1) % 4 : 0
  const points =
    previous && previous.result?.matchWinner === undefined
      ? [...previous.points]
      : [0, 0]
  const deck = shuffledDeck().filter((card) => card % 13 >= 7)
  const hands = Array.from({ length: 4 }, () =>
    deck.splice(0, 5).sort((a, b) => a - b),
  )
  return {
    hands,
    up: deck[0],
    dealer,
    turn: (dealer + 1) % 4,
    phase: 'offer',
    trick: [],
    lastTrick: [],
    taken: [0, 0],
    points,
  }
}

export function euchreView(game: EuchreHand, seat: number): EuchreView {
  return {
    hand: game.hands[seat],
    up: game.up,
    turn: game.turn,
    dealer: game.dealer,
    phase: game.phase,
    trump: game.trump,
    maker: game.maker,
    alone: game.alone,
    suits: game.turn === seat ? availableSuits(game) : [],
    canPass: canPass(game, seat),
    legal:
      game.phase === 'discard' && seat === game.dealer
        ? game.hands[seat]
        : legalCards(game, seat),
    taken: game.taken,
    points: game.points,
    trick: game.trick,
    lastTrick: game.lastTrick,
    result: game.result,
  }
}

export function chooseTrump(
  game: EuchreHand,
  seat: number,
  trump: number,
  alone: boolean,
) {
  if (
    seat !== game.turn ||
    !availableSuits(game).includes(trump) ||
    typeof alone !== 'boolean'
  )
    throw Error('Choose an available trump suit.')
  game.trump = trump
  game.maker = seat
  game.alone = alone ? seat : undefined
  if (game.phase === 'name') {
    startPlay(game)
    return
  }
  game.hands[game.dealer].push(game.up)
  game.phase = 'discard'
  game.turn = game.dealer
}

export function discardDealer(game: EuchreHand, seat: number, card: number) {
  if (
    game.phase !== 'discard' ||
    seat !== game.dealer ||
    !game.hands[seat].includes(card)
  )
    throw Error('The dealer must discard a card from their hand.')
  game.hands[seat] = game.hands[seat].filter((held) => held !== card)
  startPlay(game)
}

function nextSeat(game: EuchreHand, seat: number) {
  const next = (seat + 1) % 4
  return game.alone !== undefined && next === (game.alone + 2) % 4
    ? (next + 1) % 4
    : next
}

function startPlay(game: EuchreHand) {
  game.phase = 'play'
  game.turn = nextSeat(game, game.dealer)
}

function availableSuits(game: EuchreHand) {
  if (game.phase === 'offer') return [suit(game.up)]
  if (game.phase === 'name')
    return [0, 1, 2, 3].filter((value) => value !== suit(game.up))
  return []
}

function canPass(game: EuchreHand, seat: number) {
  return (
    seat === game.turn &&
    (game.phase === 'offer' || (game.phase === 'name' && seat !== game.dealer))
  )
}

export function pass(game: EuchreHand, seat: number) {
  if (!canPass(game, seat)) throw Error('Choose a trump suit.')
  if (seat === game.dealer) game.phase = 'name'
  game.turn = (seat + 1) % 4
}

function legalCards(game: EuchreHand, seat: number) {
  if (game.phase !== 'play' || game.turn !== seat) return []
  return follows(game.hands[seat], game.trick, game.trump!)
}

export function playCard(game: EuchreHand, seat: number, card: number) {
  if (!legalCards(game, seat).includes(card))
    throw Error('Choose a legal card.')
  game.hands[seat] = game.hands[seat].filter((held) => held !== card)
  game.trick.push({ seat, card })
  if (game.trick.length < (game.alone === undefined ? 4 : 3)) {
    game.turn = nextSeat(game, seat)
    return
  }
  const winner = trickWinner(game.trick, game.trump!)
  game.taken[winner % 2]++
  game.turn = winner
  game.lastTrick = game.trick
  game.trick = []
  if (game.taken[0] + game.taken[1] === 5) finish(game)
}

function finish(game: EuchreHand) {
  const makers = game.maker! % 2
  const tricks = game.taken[makers]
  const team = tricks < 3 ? 1 - makers : makers
  const points =
    tricks < 3 ? 2 : tricks < 5 ? 1 : game.alone === undefined ? 2 : 4
  game.points[team] += points
  game.result = {
    team,
    points,
    matchWinner: game.points[team] >= 10 ? team : undefined,
  }
  game.phase = 'finished'
}

export function actEuchre(game: EuchreHand, seat: number, move: EuchreMove) {
  switch (move?.kind) {
    case 'pass':
      return pass(game, seat)
    case 'trump':
      return chooseTrump(game, seat, move.suit, move.alone)
    case 'discard':
      return discardDealer(game, seat, move.card)
    case 'play':
      return playCard(game, seat, move.card)
    default:
      throw Error('Choose a Euchre action.')
  }
}
