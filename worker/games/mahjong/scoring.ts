import type {
  MahjongScore,
  Meld,
  WinMethod,
} from '../../../shared/games/mahjong'
import { isOrphans, isTerminal, standardShapes, type Shape } from './shapes'

type Win = {
  hand: number[]
  melds: Meld[]
  seatWind: number
  roundWind: number
  method: WinMethod
  tile: number
  lastTile?: boolean
  kongDraws?: number
  blessing?: 'heaven' | 'earth'
}

export function scoreHand(win: Win): MahjongScore | undefined {
  if (!win.melds.length && isOrphans(win.hand)) return limit('Thirteen orphans')
  const shapes = standardShapes(win.hand, 4 - win.melds.length)
  let best: MahjongScore | undefined
  for (const shape of shapes) {
    const score = scoreShape(win, shape)
    if (!best || best.fan < score.fan) best = score
  }
  return best
}

function limit(label: string): MahjongScore {
  return { fan: 10, patterns: [{ label, fan: 10 }] }
}

function nineGates({ hand, melds, method, tile }: Win) {
  if (
    melds.length ||
    hand.some(
      (value) => value >= 27 || Math.floor(value / 9) !== Math.floor(tile / 9),
    )
  )
    return false
  const counts = Array<number>(9).fill(0)
  for (const value of hand) counts[value % 9]++
  if (method !== 'draw') counts[tile % 9]--
  return counts.every(
    (count, rank) => count >= (rank === 0 || rank === 8 ? 3 : 1),
  )
}

function scoreShape(win: Win, shape: Shape): MahjongScore {
  const { hand, melds, seatWind, roundWind, method } = win
  const sets = [...melds, ...shape.sets]
  const tiles = [...hand, ...melds.flatMap((meld) => meld.tiles)]
  const suits = new Set(
    tiles.filter((tile) => tile < 27).map((tile) => Math.floor(tile / 9)),
  )
  const honors = tiles.some((tile) => tile >= 27)
  const matching = sets
    .filter((set) => set.kind !== 'chow')
    .map((set) => set.tiles[0])
  const dragons = matching.filter((tile) => tile >= 31)
  if (win.blessing === 'heaven') return limit('Heavenly hand')
  if (win.blessing === 'earth') return limit('Earthly hand')
  if (win.method === 'draw' && (win.kongDraws ?? 0) >= 2)
    return limit('Consecutive kong draws')
  if (nineGates(win)) return limit('Nine gates')
  if (!suits.size) return limit('All honors')
  if (tiles.every(isTerminal)) return limit('All terminals')
  const windSets = matching.filter((tile) => tile >= 27 && tile < 31).length
  if (windSets === 4) return limit('Big four winds')
  if (windSets === 3 && shape.pair >= 27 && shape.pair < 31)
    return limit('Little four winds')
  if (sets.every((set) => set.kind === 'kong')) return limit('Four kongs')
  if (
    !melds.length &&
    matching.length === 4 &&
    (method === 'draw' || shape.pair === win.tile)
  )
    return limit('Four concealed pungs')

  const patterns: MahjongScore['patterns'] = []
  const add = (label: string, fan: number) => patterns.push({ label, fan })

  if (!matching.length) add('All chows', 1)
  if (!melds.length) add('Concealed hand', 1)
  if (method === 'draw') add('Self-draw', 1)
  if (dragons.length) add('Dragon sets', dragons.length)
  if (matching.includes(27 + seatWind)) add('Seat wind', 1)
  if (matching.includes(27 + roundWind)) add('Prevailing wind', 1)
  if (
    matching.length === 4 &&
    tiles.every((tile) => tile >= 27 || isTerminal(tile))
  )
    add('Terminals and honors', 1)
  if (method === 'rob') add('Robbing a kong', 1)
  if (win.kongDraws && method === 'draw') add('Kong replacement draw', 1)
  if (win.lastTile && method === 'draw') add('Last wall draw', 1)
  if (suits.size === 1 && honors) add('Half flush', 3)
  if (matching.length === 4) add('All pungs and kongs', 3)
  if (dragons.length === 2 && shape.pair >= 31) add('Little three dragons', 3)
  if (dragons.length === 3) add('Big three dragons', 5)
  if (suits.size === 1 && !honors) add('Full flush', 7)

  return {
    fan: Math.min(
      10,
      patterns.reduce((sum, pattern) => sum + pattern.fan, 0),
    ),
    patterns,
  }
}

const basePoints = [1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128]

export function payments(
  winner: number,
  from: number | undefined,
  fan: number,
  liable?: number,
) {
  const base = basePoints[fan]
  const received = base * (from === undefined ? 6 : 4)
  return Array.from({ length: 4 }, (_, seat) => {
    if (seat === winner) return received
    const payer = from ?? liable
    return payer === undefined ? -base * 2 : payer === seat ? -received : 0
  })
}
