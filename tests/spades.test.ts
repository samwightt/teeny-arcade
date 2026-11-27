import { expect, test } from 'vitest'
import {
  dealSpades,
  bid,
  contracts,
  playSpade,
  legalSpades,
  spadesScore,
} from '../worker/games/spades/rules'

test('four seats bid in order and opposite seats partner', () => {
  const game = dealSpades()
  expect(new Set(game.hands.flat()).size).toBe(52)
  expect(() => bid(game, 1, 2)).toThrow()
  expect(() => bid(game, 0, 14)).toThrow()
  for (const [seat, value] of [0, 2, 3, 4].entries())
    bid(game, seat, value)
  expect(game.turn).toBe(0)
  expect(game.bids).toEqual([0, 2, 3, 4])
  expect(contracts(game)).toEqual([3, 6])
  expect(() => bid(game, 0, 1)).toThrow()
})

test('follow the led suit, trump when void, and let the winner open the next trick', () => {
  const game = dealSpades()
  for (let seat = 0; seat < 4; seat++) bid(game, seat, 3)
  game.hands = [
    [0, 51],
    [12, 50],
    [39, 26],
    [1, 40],
  ]
  expect(legalSpades(game, 0)).toEqual([0])
  playSpade(game, 0, 0)
  expect(() => playSpade(game, 1, 50)).toThrow()
  playSpade(game, 1, 12)
  playSpade(game, 2, 39)
  playSpade(game, 3, 1)
  expect(game.turn).toBe(2)
  expect(game.taken).toEqual([0, 0, 1, 0])
  expect(game.broken).toBe(true)
})

test('final scores account for contracts, overtricks, and both nil outcomes', () => {
  const game = dealSpades()
  game.bids = [0, 5, 4, 0]
  game.taken = [0, 5, 6, 2]
  expect(spadesScore(game)).toEqual([142, -50])
  game.taken = [0, 4, 8, 1]
  expect(spadesScore(game)).toEqual([144, -150])
})
