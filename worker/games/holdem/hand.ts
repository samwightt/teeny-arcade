import type {
  HoldemMove,
  HoldemResult,
  HoldemView,
} from '../../../shared/games/holdem'
import { settlePots } from './pots'
import { bestHand } from './rank'
import { shuffledDeck } from '../trick-deck'

const smallBlind = 1
const bigBlind = 2

type Player = {
  hole: number[]
  stack: number
  committed: number
  street: number
  folded: boolean
}

export type HoldemHand = {
  players: Player[]
  deck: number[]
  board: number[]
  button: number
  turn: number
  price: number
  lastRaise: number
  pending: number[]
  actedAt: (number | null)[]
  result?: HoldemResult
}

export function dealHoldem(stacks: number[], button = 0): HoldemHand {
  const deck = shuffledDeck()
  const players = stacks.map((stack) => ({
    hole: stack ? deck.splice(0, 2) : [],
    stack,
    committed: 0,
    street: 0,
    folded: !stack,
  }))
  const funded = (seat: number) => players[seat].hole.length > 0
  const active = players.filter((player) => !player.folded).length
  const small = active === 2 ? button : nextSeat(button, players.length, funded)
  const big = nextSeat(small, players.length, funded)
  commit(players[small], Math.min(players[small].stack, smallBlind))
  commit(players[big], Math.min(players[big].stack, bigBlind))
  const hand: HoldemHand = {
    players,
    deck,
    board: [],
    button,
    turn: nextSeat(big, players.length, funded),
    price: bigBlind,
    lastRaise: bigBlind,
    actedAt: players.map(() => null),
    pending: players.flatMap((player, seat) => (player.stack ? [seat] : [])),
  }
  advance(hand, big)
  return hand
}

function nextSeat(
  after: number,
  seats: number,
  include: (seat: number) => boolean,
) {
  for (let offset = 1; offset <= seats; offset++) {
    const seat = (after + offset) % seats
    if (include(seat)) return seat
  }
  return -1
}

function commit(player: Player, chips: number) {
  player.stack -= chips
  player.street += chips
  player.committed += chips
}

export function holdemView(hand: HoldemHand, seat: number): HoldemView {
  return {
    turn: hand.turn,
    hole: hand.players[seat].hole,
    board: hand.board,
    button: hand.button,
    players: hand.players.map(({ stack, street, folded, hole }) => ({
      stack,
      street,
      folded,
      seated: hole.length > 0,
    })),
    actions:
      hand.turn === seat && !hand.result
        ? {
            call: callAmount(hand, seat),
            raise: raiseBounds(hand, seat),
            opening: hand.price === 0,
          }
        : undefined,
    pot: hand.players.reduce((sum, player) => sum + player.committed, 0),
    result: hand.result,
  }
}

export function act(hand: HoldemHand, seat: number, move: HoldemMove) {
  if (hand.result || hand.turn !== seat || !hand.pending.includes(seat))
    throw Error('Wait for your turn.')
  const player = hand.players[seat]
  switch (move?.kind) {
    case 'fold':
      player.folded = true
      break
    case 'call':
      commit(player, callAmount(hand, seat))
      break
    case 'raise': {
      const to = move.to
      const bounds = raiseBounds(hand, seat)
      if (
        !Number.isInteger(to) ||
        !bounds ||
        to < bounds.min ||
        to > bounds.max
      )
        throw Error('Enter a valid bet or raise.')
      commit(player, to - player.street)
      if (to - hand.price >= hand.lastRaise) hand.lastRaise = to - hand.price
      hand.price = to
      hand.pending = hand.players.flatMap((other, i) =>
        !other.folded && other.stack > 0 ? [i] : [],
      )
      break
    }
    default:
      throw Error('Choose a poker action.')
  }
  hand.actedAt[seat] = hand.price
  hand.pending = hand.pending.filter((pending) => pending !== seat)
  advance(hand, seat)
}

function advance(hand: HoldemHand, after: number) {
  const liveCount = hand.players.filter((player) => !player.folded).length
  if (liveCount === 1) {
    finish(hand, 'fold')
    return
  }
  const stacks = canAct(hand)
  if (stacks.length <= 1)
    hand.pending = stacks.filter((seat) => callAmount(hand, seat) > 0)
  if (hand.pending.length) {
    hand.turn = nextSeat(after, hand.players.length, (seat) =>
      hand.pending.includes(seat),
    )
    return
  }
  if (hand.board.length === 5) {
    finish(hand, 'showdown')
    return
  }
  hand.deck.shift()
  hand.board.push(...hand.deck.splice(0, hand.board.length ? 1 : 3))
  hand.price = 0
  hand.lastRaise = bigBlind
  hand.actedAt.fill(null)
  for (const player of hand.players) player.street = 0
  hand.pending = canAct(hand)
  advance(hand, hand.button)
}

function finish(hand: HoldemHand, kind: HoldemResult['kind']) {
  const ranks = hand.players.map((player) =>
    player.folded
      ? null
      : kind === 'showdown'
        ? bestHand([...player.hole, ...hand.board])
        : { value: 0, label: null },
  )
  const settlement = settlePots(
    hand.players.map((player) => player.committed),
    ranks.map((rank) => rank?.value ?? null),
    hand.button,
  )
  hand.players.forEach((player, seat) => {
    player.stack += settlement.payouts[seat]
  })
  hand.result = {
    kind,
    ...settlement,
    revealed: hand.players.map((player, seat) =>
      kind === 'showdown' && ranks[seat] ? player.hole : null,
    ),
    ranks: ranks.map((rank) => rank?.label ?? null),
  }
  hand.turn = -1
}

function canAct(hand: HoldemHand) {
  return hand.players.flatMap((player, seat) =>
    !player.folded && player.stack > 0 ? [seat] : [],
  )
}

function callAmount(hand: HoldemHand, seat: number) {
  const player = hand.players[seat]
  const price =
    canAct(hand).length <= 1
      ? Math.max(
          0,
          ...hand.players
            .filter((other, index) => index !== seat && !other.folded)
            .map((other) => other.street),
        )
      : hand.price
  return Math.min(player.stack, Math.max(0, price - player.street))
}

function raiseBounds(hand: HoldemHand, seat: number) {
  const previous = hand.actedAt[seat]
  const player = hand.players[seat]
  const max = player.street + player.stack
  if (
    canAct(hand).length <= 1 ||
    max <= hand.price ||
    (previous !== null && hand.price - previous < hand.lastRaise)
  )
    return undefined
  return { min: Math.min(max, hand.price + hand.lastRaise), max }
}

export function replayHoldem(previous?: HoldemHand) {
  const stacks = previous?.players.map((player) => player.stack)
  if (!stacks || stacks.filter(Boolean).length < 2)
    return dealHoldem([100, 100, 100, 100])
  const button = nextSeat(
    previous!.button,
    stacks.length,
    (seat) => stacks[seat] > 0,
  )
  return dealHoldem(stacks, button)
}
