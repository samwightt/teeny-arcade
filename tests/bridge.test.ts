import { expect, test } from 'vitest'
import {
  bridgeView,
  dealBridge,
  makeCall,
  playBridge,
} from '../worker/games/bridge/hand'

test('dealer opens the Bridge auction and each seat receives only its own thirteen cards', () => {
  const game = dealBridge()
  expect(game.turn).toBe(game.dealer)
  expect(new Set(game.hands.flat()).size).toBe(52)
  const view = bridgeView(game, 1)
  expect(view.hand).toEqual(game.hands[1])
  expect(view.hand).toHaveLength(13)
  expect(view).not.toHaveProperty('hands')
  expect(view.dummy).toBeUndefined()
})

test('the auction enforces ascending bids and doubles and finds the first declarer of the final strain', () => {
  const game = dealBridge()
  expect(() => makeCall(game, 1, { kind: 'pass' })).toThrow()
  expect(() => makeCall(game, 0, { kind: 'double' })).toThrow()
  makeCall(game, 0, { kind: 'bid', level: 1, strain: 2 })
  makeCall(game, 1, { kind: 'pass' })
  expect(() =>
    makeCall(game, 2, { kind: 'bid', level: 1, strain: 1 }),
  ).toThrow()
  expect(() => makeCall(game, 2, { kind: 'double' })).toThrow()
  makeCall(game, 2, { kind: 'bid', level: 2, strain: 2 })
  makeCall(game, 3, { kind: 'double' })
  makeCall(game, 0, { kind: 'redouble' })
  for (const seat of [1, 2, 3]) makeCall(game, seat, { kind: 'pass' })
  expect(game.contract).toEqual({
    level: 2,
    strain: 2,
    declarer: 0,
    multiplier: 4,
  })
  expect(game.turn).toBe(1)
})

test('four opening passes end the hand without changing the rubber score', () => {
  const game = dealBridge()
  game.ledger.below[1] = 60
  game.ledger.totals[1] = 60
  for (const seat of [0, 1, 2, 3]) makeCall(game, seat, { kind: 'pass' })
  expect(game.result).toEqual({ kind: 'passed' })
  expect(game.contract).toBeUndefined()
  const next = dealBridge(game)
  expect(next.dealer).toBe(1)
  expect(next.turn).toBe(1)
  expect(next.ledger).toEqual(game.ledger)
})

test('the opening lead reveals dummy and only declarer may play its legal cards', () => {
  const game = dealBridge()
  game.hands = [[3], [0], [1, 13], [2]]
  makeCall(game, 0, { kind: 'bid', level: 1, strain: 4 })
  for (const seat of [1, 2, 3]) makeCall(game, seat, { kind: 'pass' })
  expect(bridgeView(game, 3).dummy).toBeUndefined()
  playBridge(game, 1, 0)
  expect(bridgeView(game, 3).dummy).toEqual({ seat: 2, hand: [1, 13] })
  expect(bridgeView(game, 0).legal).toEqual([1])
  expect(bridgeView(game, 2).legal).toEqual([])
  expect(() => playBridge(game, 2, 1)).toThrow()
  expect(() => playBridge(game, 0, 13)).toThrow()
  playBridge(game, 0, 1)
  playBridge(game, 3, 2)
  playBridge(game, 0, 3)
  expect(game.turn).toBe(0)
  expect(game.taken).toEqual([1, 0])
})

test('trump wins the last trick, settles the rubber, and replay resets the totals', () => {
  const game = dealBridge()
  game.contract = { level: 4, strain: 2, declarer: 0, multiplier: 1 }
  game.turn = 1
  game.hands = [[38], [12], [2], [5]]
  game.taken = [9, 3]
  game.ledger.games = [1, 0]
  game.ledger.totals = [100, 0]
  for (const [seat, card] of [
    [1, 12],
    [0, 2],
    [3, 5],
    [0, 38],
  ])
    playBridge(game, seat, card)
  expect(game.taken).toEqual([10, 3])
  expect(game.result).toMatchObject({
    kind: 'played',
    below: 120,
    above: 0,
    rubberBonus: 700,
    winners: [0],
  })
  expect(game.ledger.totals).toEqual([920, 0])
  expect(dealBridge(game).ledger.totals).toEqual([0, 0])
})
