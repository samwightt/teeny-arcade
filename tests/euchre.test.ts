import { expect, test } from 'vitest'
import {
  chooseTrump,
  dealEuchre,
  discardDealer,
  euchreView,
  pass,
  playCard,
} from '../worker/games/euchre/hand'

test('Euchre deals five cards privately at four seats and offers a public turn-up', () => {
  const game = dealEuchre()
  expect(game.turn).toBe(1)
  expect(game.hands.map((hand) => hand.length)).toEqual([5, 5, 5, 5])
  expect(new Set([...game.hands.flat(), game.up]).size).toBe(21)
  expect([...game.hands.flat(), game.up].every((card) => card % 13 >= 7)).toBe(
    true,
  )
  const view = euchreView(game, 2)
  expect(view.hand).toEqual(game.hands[2])
  expect(view.up).toBe(game.up)
  expect(view).not.toHaveProperty('hands')
})

test('ordering up trump requires the dealer to pick up and discard in private', () => {
  const game = dealEuchre()
  const suit = Math.floor(game.up / 13)
  const hidden = game.hands[0][0]
  expect(() => chooseTrump(game, 2, suit, false)).toThrow()
  expect(() => chooseTrump(game, 1, (suit + 1) % 4, false)).toThrow()
  chooseTrump(game, 1, suit, false)
  expect(game.phase).toBe('discard')
  expect(game.hands[0]).toHaveLength(6)
  expect(game.hands[0]).toContain(game.up)
  expect(() => discardDealer(game, 1, hidden)).toThrow()
  discardDealer(game, 0, hidden)
  expect(game.hands[0]).toHaveLength(5)
  expect(game.phase).toBe('play')
  expect(game.turn).toBe(1)
  expect(euchreView(game, 1)).not.toHaveProperty('discard')
})

test('four passes turn down the suit and the dealer must name a different trump', () => {
  const game = dealEuchre()
  const upSuit = Math.floor(game.up / 13)
  for (const seat of [1, 2, 3, 0]) pass(game, seat)
  expect(game.phase).toBe('name')
  expect(game.turn).toBe(1)
  expect(() => chooseTrump(game, 1, upSuit, false)).toThrow()
  for (const seat of [1, 2, 3]) pass(game, seat)
  expect(() => pass(game, 0)).toThrow()
  chooseTrump(game, 0, (upSuit + 1) % 4, true)
  expect(game.phase).toBe('play')
  expect(game.maker).toBe(0)
  expect(game.alone).toBe(0)
  expect(game.hands.every((hand) => hand.length === 5)).toBe(true)
})

test('the left bower follows trump and the right bower wins the trick', () => {
  const game = dealEuchre()
  game.up = 27
  game.hands = [[36, 12], [34], [22, 24], [35]]
  chooseTrump(game, 1, 2, false)
  discardDealer(game, 0, 27)
  playCard(game, 1, 34)
  expect(euchreView(game, 2).legal).toEqual([22])
  expect(() => playCard(game, 2, 24)).toThrow()
  for (const [seat, card] of [
    [2, 22],
    [3, 35],
    [0, 36],
  ])
    playCard(game, seat, card)
  expect(game.turn).toBe(3)
  expect(game.taken).toEqual([0, 1])
  expect(game.lastTrick.map((play) => play.card)).toEqual([34, 22, 35, 36])
})

test('the lone maker skips their partner, scores a march, and resets a finished match on replay', () => {
  const game = dealEuchre()
  game.up = 27
  game.hands = [[36], [35], [22], [8]]
  game.points = [2, 6]
  chooseTrump(game, 1, 2, true)
  discardDealer(game, 0, 27)
  game.taken = [0, 4]
  playCard(game, 1, 35)
  playCard(game, 2, 22)
  expect(game.turn).toBe(0)
  expect(euchreView(game, 3).legal).toEqual([])
  playCard(game, 0, 36)
  expect(game.result).toEqual({ team: 1, points: 4, matchWinner: 1 })
  expect(game.points).toEqual([2, 10])
  const next = dealEuchre(game)
  expect(next.points).toEqual([0, 0])
  expect(next.dealer).toBe(1)
})
