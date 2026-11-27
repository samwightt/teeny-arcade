import { expect, test } from 'vitest'
import { isOrphans, standardShapes } from '../worker/games/mahjong/shapes'
import { payments, scoreHand } from '../worker/games/mahjong/scoring'

test('winning shapes recognize four sets and a pair, exposed sets, and thirteen orphans', () => {
  const hand = [0, 1, 2, 5, 6, 7, 11, 12, 13, 28, 28, 28, 29, 29]
  expect(standardShapes(hand, 4)).toContainEqual({
    pair: 29,
    sets: [
      { kind: 'chow', tiles: [0, 1, 2] },
      { kind: 'chow', tiles: [5, 6, 7] },
      { kind: 'chow', tiles: [11, 12, 13] },
      { kind: 'pung', tiles: [28, 28, 28] },
    ],
  })
  expect(standardShapes(hand.slice(3), 3)).toHaveLength(1)
  expect(standardShapes([7, 8, 9, 29, 29], 1)).toEqual([])
  expect(standardShapes([27, 28, 29, 30, 30], 1)).toEqual([])
  expect(isOrphans([0, 0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33])).toBe(
    true,
  )
})

test('an ordinary zero-fan hand is eligible and scoring counts matching winds and dragons', () => {
  const base = {
    seatWind: 0,
    roundWind: 0,
    method: 'discard' as const,
    tile: 29,
  }
  const hand = [5, 6, 7, 11, 12, 13, 28, 28, 28, 29, 29]
  const open = [{ kind: 'chow' as const, tiles: [0, 1, 2], from: 1 }]
  expect(scoreHand({ ...base, hand, melds: open })).toEqual({
    fan: 0,
    patterns: [],
  })
  expect(
    scoreHand({ ...base, hand: hand.slice(1), melds: open }),
  ).toBeUndefined()
  const honors = [{ kind: 'pung' as const, tiles: [27, 27, 27], from: 1 }]
  const dragons = [0, 1, 2, 11, 12, 13, 31, 31, 31, 29, 29]
  expect(scoreHand({ ...base, hand: dragons, melds: honors })).toMatchObject({
    fan: 3,
  })
})

test('limit patterns include thirteen orphans, nine gates, and consecutive kong draws', () => {
  const base = {
    seatWind: 0,
    roundWind: 0,
    method: 'discard' as const,
    tile: 0,
    melds: [],
  }
  const orphans = [0, 0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33]
  expect(scoreHand({ ...base, hand: orphans })).toEqual({
    fan: 10,
    patterns: [{ label: 'Thirteen orphans', fan: 10 }],
  })
  const gates = [0, 0, 0, 1, 2, 3, 4, 4, 5, 6, 7, 8, 8, 8]
  expect(scoreHand({ ...base, tile: 4, hand: gates })?.patterns[0].label).toBe(
    'Nine gates',
  )
  expect(
    scoreHand({ ...base, tile: 0, hand: gates })?.patterns[0].label,
  ).not.toBe('Nine gates')
  const ordinary = [0, 1, 2, 5, 6, 7, 11, 12, 13, 28, 28, 28, 29, 29]
  expect(
    scoreHand({ ...base, method: 'draw', hand: ordinary, kongDraws: 2 })?.fan,
  ).toBe(10)
})

test('Hong Kong payouts charge the discarder, all self-draw losers, or the liable seat', () => {
  expect(payments(1, 0, 3)).toEqual([-32, 32, 0, 0])
  expect(payments(1, 0, 0)).toEqual([-4, 4, 0, 0])
  expect(payments(1, undefined, 5)).toEqual([-48, 144, -48, -48])
  expect(payments(1, undefined, 5, 3)).toEqual([0, 144, 0, -144])
  expect(payments(1, 2, 10, 3)).toEqual([0, 512, -512, 0])
})
