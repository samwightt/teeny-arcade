import { isChowStart, type Claim } from '../../../shared/games/mahjong'
import { isOrphans, standardShapes } from './shapes'
import type { MahjongHand } from './hand'

export type Offer = {
  id: string
  from: number
  tile: number
  kong?: 'promoted' | 'concealed'
  answers: Partial<Record<number, string>>
}

export function claimsFor(game: MahjongHand, seat: number): Claim[] {
  const offer = game.offer
  if (!offer || offer.from === seat || Object.hasOwn(offer.answers, seat))
    return []
  const { tile, from } = offer
  const hand = game.hands[seat]
  const choices: Claim[] = []
  const complete = [...hand, tile]
  const meldCount = game.melds[seat].length
  if (
    (!meldCount && isOrphans(complete)) ||
    (offer.kong !== 'concealed' &&
      standardShapes(complete, 4 - meldCount).length)
  )
    choices.push({ id: 'win', tiles: [] })
  if (offer.kong) return choices
  const matching = hand.filter((value) => value === tile).length
  if (matching === 3 && game.wall.length)
    choices.push({ id: 'kong', tiles: [tile, tile, tile, tile] })
  if (matching >= 2 && hand.some((value) => value !== tile))
    choices.push({ id: 'pung', tiles: [tile, tile, tile] })
  if (seat === (from + 1) % 4) {
    for (let start = tile - 2; start <= tile; start++) {
      if (!isChowStart(start)) continue
      const tiles = [start, start + 1, start + 2]
      if (
        tiles.every((value) => value === tile || hand.includes(value)) &&
        canDiscardAfterChow(hand, tiles, tile)
      )
        choices.push({ id: 'chow-' + start, tiles })
    }
  }
  return choices
}

export function meldDiscardRestrictions(tiles: number[], claimed: number) {
  const remaining = tiles.filter((tile) => tile !== claimed)
  if (remaining.length !== 2) return [claimed]
  const [first, second] = remaining
  if (second - first !== 1) return [claimed]
  const ends = [first - 1, second + 1]
  return ends.filter((tile) => Math.floor(tile / 9) === Math.floor(claimed / 9))
}

function canDiscardAfterChow(hand: number[], tiles: number[], claimed: number) {
  const rest = [...hand]
  for (const tile of tiles) {
    if (tile !== claimed) rest.splice(rest.indexOf(tile), 1)
  }
  const restricted = meldDiscardRestrictions(tiles, claimed)
  return rest.some((tile) => !restricted.includes(tile))
}
