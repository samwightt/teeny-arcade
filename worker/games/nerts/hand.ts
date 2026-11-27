import type {
  NertsMove,
  NertsResult,
  NertsView,
  StuckVote,
} from '../../../shared/games/nerts'
import { moveCard, optionsFor } from './moves'
import { shuffledDeck } from '../trick-deck'

type Player = {
  nerts: number[]
  work: number[][]
  stock: number[]
  waste: number[]
  total: number
  sequence: number
}

export type NertsHand = {
  id: string
  players: Player[]
  foundations: number[][]
  votes: (StuckVote | null)[]
  result?: NertsResult
}

export function dealNerts(previous?: NertsHand): NertsHand {
  return {
    id: crypto.randomUUID(),
    foundations: [],
    votes: [null, null, null, null],
    players: Array.from({ length: 4 }, (_, seat) => {
      const deck = shuffledDeck().map((card) => card + 52 * seat)
      return {
        nerts: deck.splice(0, 13),
        work: Array.from({ length: 4 }, () => deck.splice(0, 1)),
        stock: deck,
        waste: [],
        sequence: 0,
        total: previous?.result?.winners.length
          ? 0
          : (previous?.players[seat].total ?? 0),
      }
    }),
  }
}

export function nertsView(game: NertsHand, seat: number): NertsView {
  const player = game.players[seat]
  return {
    round: game.id,
    sequence: player.sequence,
    nertsTop: player.nerts.at(-1),
    wasteTop: player.waste.at(-1),
    stockCount: player.stock.length,
    work: player.work,
    foundations: game.foundations.map((pile) => ({
      top: pile.at(-1)!,
      count: pile.length,
    })),
    result: game.result,
    votes: game.votes,
    options: optionsFor(game, seat),
    players: game.players.map((player) => ({
      remaining: player.nerts.length,
      total: player.total,
    })),
  }
}

export function turnStock(game: NertsHand, seat: number) {
  if (game.result) throw Error('The hand is over.')
  const player = game.players[seat]
  if (!player.stock.length) {
    if (!player.waste.length) throw Error('There are no stock cards left.')
    player.stock = player.waste.reverse()
    player.waste = []
    game.votes[seat] = null
    return
  }
  player.waste.push(...player.stock.splice(-3).reverse())
  game.votes[seat] = null
}

export { moveCard } from './moves'

export function callNerts(game: NertsHand, seat: number) {
  if (game.result || game.players[seat].nerts.length)
    throw Error('Empty your Nerts pile first.')
  finish(game, seat)
}

function finish(game: NertsHand, caller: number | null) {
  const scores = game.players.map((player) => -2 * player.nerts.length || 0)
  for (const pile of game.foundations) {
    for (const card of pile) scores[Math.floor(card / 52)]++
  }
  for (const [seat, player] of game.players.entries())
    player.total += scores[seat]
  const top = Math.max(...game.players.map((player) => player.total))
  const winners =
    top < 100
      ? []
      : game.players.flatMap((player, seat) =>
          player.total === top ? [seat] : [],
        )
  game.result = { caller, scores, winners }
}

export function voteStuck(game: NertsHand, seat: number, vote: StuckVote) {
  if (game.result || (vote !== 'rotate' && vote !== 'end'))
    throw Error('Choose a valid table vote.')
  game.votes[seat] = vote
  if (!game.votes.every((choice) => choice === vote)) return
  game.votes.fill(null)
  if (vote === 'end') finish(game, null)
  else {
    for (const player of game.players) {
      player.sequence++
      player.stock.push(...player.waste.reverse())
      player.waste = []
      const top = player.stock.pop()
      if (top !== undefined) player.stock.unshift(top)
    }
  }
}

export function actNerts(
  game: NertsHand,
  seat: number,
  round: string,
  sequence: number,
  move: NertsMove,
) {
  const player = game.players[seat]
  if (game.id !== round || player.sequence !== sequence)
    throw Error('Your layout changed. Try again.')
  switch (move?.kind) {
    case 'stock':
      turnStock(game, seat)
      break
    case 'play':
      moveCard(game, seat, move.card, move.destination)
      break
    case 'call':
      callNerts(game, seat)
      break
    case 'vote':
      voteStuck(game, seat, move.vote)
      break
    default:
      throw Error('Choose a Nerts action.')
  }
  player.sequence++
}
