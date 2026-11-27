import type {
  MahjongResult,
  MahjongView,
  Meld,
  WinMethod,
} from '../../../shared/games/mahjong'
import { isOrphans, standardShapes } from './shapes'
import { payments, scoreHand } from './scoring'
import { claimsFor, meldDiscardRestrictions, type Offer } from './claims'

export type MahjongHand = {
  turn: number
  dealer: number
  roundWind: number
  totals: number[]
  wall: number[]
  hands: number[][]
  discards: number[][]
  melds: Meld[][]
  offer?: Offer
  result?: MahjongResult
  discardCount: number
  restricted?: number[]
  drawn?: number
  kongDraws: number
  liable: (number | null)[]
}

export function dealMahjong(previous?: MahjongHand): MahjongHand {
  const rotate =
    previous?.result?.kind === 'win' &&
    previous.dealer !== previous.result.winner
  const dealer = ((previous?.dealer ?? 0) + Number(rotate)) % 4
  const roundWind =
    ((previous?.roundWind ?? 0) + Number(rotate && dealer === 0)) % 4
  const totals = previous ? tableTotals(previous) : [0, 0, 0, 0]
  const wall = Array.from({ length: 136 }, (_, index) => Math.floor(index / 4))
  for (let index = wall.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[wall[index], wall[other]] = [wall[other], wall[index]]
  }
  const hands = Array.from({ length: 4 }, (_, seat) =>
    wall.splice(0, seat === dealer ? 14 : 13).sort((a, b) => a - b),
  )
  return {
    turn: dealer,
    dealer,
    roundWind,
    totals,
    wall,
    hands,
    discards: [[], [], [], []],
    melds: [[], [], [], []],
    discardCount: 0,
    kongDraws: 0,
    liable: [null, null, null, null],
    drawn: hands[dealer][0],
  }
}

export function mahjongView(game: MahjongHand, seat: number): MahjongView {
  return {
    turn: game.turn,
    discards: game.discards,
    melds: game.melds,
    discardable: discardable(game, seat),
    hand: game.hands[seat],
    roundWind: game.roundWind,
    dealer: game.dealer,
    totals: tableTotals(game),
    counts: game.hands.map((hand) => hand.length),
    result: game.result,
    kongs: availableKongs(game, seat),
    canWin: canWin(game, seat),
    offer: game.offer && {
      id: game.offer.id,
      from: game.offer.from,
      tile: game.offer.tile,
      kong: game.offer.kong,
    },
    claims: claimsFor(game, seat),
    remaining: game.wall.length,
  }
}

function discardable(game: MahjongHand, seat: number) {
  if (seat !== game.turn || game.result || game.offer) return []
  return [
    ...new Set(
      game.hands[seat].filter((tile) => !game.restricted?.includes(tile)),
    ),
  ]
}

export function discard(game: MahjongHand, seat: number, tile: number) {
  if (seat !== game.turn || game.result || game.offer)
    throw Error('You cannot discard now.')
  const index = game.hands[seat].indexOf(tile)
  if (index < 0 || game.restricted?.includes(tile))
    throw Error('Choose a tile that can be discarded.')
  game.hands[seat].splice(index, 1)
  game.discards[seat].push(tile)
  game.discardCount++
  game.restricted = undefined
  game.drawn = undefined
  game.kongDraws = 0
  game.offer = { id: crypto.randomUUID(), from: seat, tile, answers: {} }
  resolveOffer(game)
}

function draw(game: MahjongHand, seat: number, replacement = false) {
  const tile = replacement ? game.wall.pop() : game.wall.shift()
  if (tile === undefined) {
    game.result = { kind: 'draw' }
    return
  }
  game.turn = seat
  game.drawn = tile
  game.kongDraws = replacement ? game.kongDraws + 1 : 0
  game.hands[seat].push(tile)
  game.hands[seat].sort((a, b) => a - b)
}

export function claim(
  game: MahjongHand,
  seat: number,
  id: string,
  choice: string,
) {
  const offer = game.offer
  const options = claimsFor(game, seat)
  if (
    !offer ||
    offer.id !== id ||
    !options.length ||
    (choice !== 'pass' && !options.some((option) => option.id === choice))
  )
    throw Error('Choose an available claim.')

  offer.answers[seat] = choice
  resolveOffer(game)
}

function resolveOffer(game: MahjongHand) {
  const offer = game.offer!
  if (game.hands.some((_, seat) => claimsFor(game, seat).length)) return

  const priority = (choice: string) =>
    choice === 'win' ? 3 : choice === 'pung' || choice === 'kong' ? 2 : 1
  const accepted = Object.entries(offer.answers)
    .filter(
      (entry): entry is [string, string] =>
        entry[1] !== undefined && entry[1] !== 'pass',
    )
    .sort(
      (a, b) =>
        priority(b[1]) - priority(a[1]) ||
        ((Number(a[0]) - offer.from + 4) % 4) -
          ((Number(b[0]) - offer.from + 4) % 4),
    )[0]

  game.offer = undefined
  if (!accepted) {
    if (offer.kong) finishKong(game, offer.from, offer.tile, offer.kong)
    else draw(game, (offer.from + 1) % 4)
    return
  }

  const seat = Number(accepted[0])
  const choice = accepted[1]
  if (choice === 'win') {
    if (offer.kong) removeTiles(game.hands[offer.from], [offer.tile])
    settle(game, seat, offer.kong ? 'rob' : 'discard', offer.tile, offer.from)
    return
  }
  const kind = choice === 'pung' || choice === 'kong' ? choice : 'chow'
  const start = Number(choice.slice(5))
  const tiles =
    kind === 'chow'
      ? [start, start + 1, start + 2]
      : Array<number>(kind === 'kong' ? 4 : 3).fill(offer.tile)
  const fromHand = [...tiles]
  fromHand.splice(fromHand.indexOf(offer.tile), 1)
  removeTiles(game.hands[seat], fromHand)
  game.discards[offer.from].pop()
  game.melds[seat].push({ kind, tiles, from: offer.from })
  const dragonSets = game.melds[seat].filter(
    (meld) => meld.tiles[0] >= 31,
  ).length
  if (game.melds[seat].length === 4 || (offer.tile >= 31 && dragonSets === 3))
    game.liable[seat] = offer.from
  if (kind === 'kong') draw(game, seat, true)
  else game.restricted = meldDiscardRestrictions(tiles, offer.tile)
  game.turn = seat
}

function settle(
  game: MahjongHand,
  seat: number,
  method: WinMethod,
  tile: number,
  from?: number,
) {
  const hand =
    from === undefined ? [...game.hands[seat]] : [...game.hands[seat], tile]
  const score = scoreHand({
    hand,
    melds: game.melds[seat],
    seatWind: (seat - game.dealer + 4) % 4,
    roundWind: game.roundWind,
    method,
    tile,
    lastTile: game.wall.length === 0,
    kongDraws: game.kongDraws,
    blessing:
      game.discardCount === 0 && !game.kongDraws && method === 'draw'
        ? 'heaven'
        : game.discardCount === 1 &&
            !game.melds.flat().length &&
            method === 'discard'
          ? 'earth'
          : undefined,
  })
  if (!score) throw Error('That hand cannot win.')
  game.result = {
    kind: 'win',
    winner: seat,
    method,
    from,
    hand,
    score,
    payments: payments(seat, from, score.fan, game.liable[seat] ?? undefined),
  }
}

function canWin(game: MahjongHand, seat: number) {
  if (
    seat !== game.turn ||
    game.result ||
    game.offer ||
    game.drawn === undefined
  )
    return false
  const hand = game.hands[seat]
  const meldCount = game.melds[seat].length
  return (
    (!meldCount && isOrphans(hand)) ||
    standardShapes(hand, 4 - meldCount).length > 0
  )
}

export function win(game: MahjongHand, seat: number) {
  if (!canWin(game, seat)) throw Error('You cannot declare a win now.')
  settle(game, seat, 'draw', game.drawn!)
}

function availableKongs(game: MahjongHand, seat: number) {
  if (
    seat !== game.turn ||
    game.result ||
    game.offer ||
    game.drawn === undefined ||
    !game.wall.length
  )
    return []
  const hand = game.hands[seat]
  return [...new Set(hand)].filter(
    (tile) =>
      hand.filter((value) => value === tile).length === 4 ||
      promotedMeld(game, seat, tile),
  )
}

function promotedMeld(game: MahjongHand, seat: number, tile: number) {
  return game.melds[seat].find(
    (meld) => meld.kind === 'pung' && meld.tiles[0] === tile,
  )
}

function removeTiles(hand: number[], tiles: number[]) {
  for (const tile of tiles) hand.splice(hand.indexOf(tile), 1)
}

export function kong(game: MahjongHand, seat: number, tile: number) {
  if (!availableKongs(game, seat).includes(tile))
    throw Error('Choose an available kong.')
  game.offer = {
    id: crypto.randomUUID(),
    from: seat,
    tile,
    answers: {},
    kong: promotedMeld(game, seat, tile) ? 'promoted' : 'concealed',
  }
  resolveOffer(game)
}

function finishKong(
  game: MahjongHand,
  seat: number,
  tile: number,
  kind: NonNullable<Offer['kong']>,
) {
  if (kind === 'promoted') {
    const meld = promotedMeld(game, seat, tile)!
    meld.kind = 'kong'
    meld.tiles.push(tile)
    removeTiles(game.hands[seat], [tile])
  } else {
    const tiles = Array<number>(4).fill(tile)
    removeTiles(game.hands[seat], tiles)
    game.melds[seat].push({ kind: 'kong', tiles })
  }
  draw(game, seat, true)
}

function tableTotals(game: MahjongHand) {
  const result = game.result
  return result?.kind === 'win'
    ? game.totals.map((total, seat) => total + result.payments[seat])
    : game.totals
}
