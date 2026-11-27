import { isChowStart, type Meld } from '../../../shared/games/mahjong'

export type Shape = { pair: number; sets: Meld[] }

export function standardShapes(hand: number[], setsNeeded: number): Shape[] {
  if (hand.length !== setsNeeded * 3 + 2) return []
  const counts = Array<number>(34).fill(0)
  for (const tile of hand) counts[tile]++
  const shapes: Shape[] = []
  for (let pair = 0; pair < counts.length; pair++) {
    if (counts[pair] < 2) continue
    counts[pair] -= 2
    for (const sets of decompose(counts)) shapes.push({ pair, sets })
    counts[pair] += 2
  }
  return shapes
}

function decompose(counts: number[]): Meld[][] {
  const tile = counts.findIndex(Boolean)
  if (tile < 0) return [[]]

  const options: Meld[] = []
  if (counts[tile] >= 3)
    options.push({ kind: 'pung', tiles: [tile, tile, tile] })
  if (isChowStart(tile) && counts[tile + 1] && counts[tile + 2])
    options.push({ kind: 'chow', tiles: [tile, tile + 1, tile + 2] })

  return options.flatMap((set) => {
    for (const part of set.tiles) counts[part]--
    const combinations = decompose(counts).map((rest) => [set, ...rest])
    for (const part of set.tiles) counts[part]++
    return combinations
  })
}

export const isTerminal = (tile: number) =>
  tile < 27 && (tile % 9 === 0 || tile % 9 === 8)

export function isOrphans(hand: number[]) {
  const unique = new Set(hand)
  return (
    hand.length === 14 &&
    unique.size === 13 &&
    [...unique].every((tile) => tile >= 27 || isTerminal(tile))
  )
}
