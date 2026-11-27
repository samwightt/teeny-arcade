import { expect, test } from 'vitest'
import { categoryLabels, type Category } from '../shared/games/pip-rally'
import {
  cardTotals,
  deal,
  pipFinished,
  roll,
  score,
  scoresFor,
} from '../worker/games/pip-rally/rules'

test('the active seat rolls five public dice and can keep selected positions for up to three rolls', () => {
  const game = deal(2)
  expect(() => roll(game, 1, [], () => 0)).toThrow()
  expect(() => roll(game, 0, [0], () => 0)).toThrow()
  roll(game, 0, [], () => 0)
  expect(game.dice).toEqual([1, 1, 1, 1, 1])
  expect(() => roll(game, 0, [5], () => 0.99)).toThrow()
  roll(game, 0, [0, 3], () => 0.99)
  expect(game.dice).toEqual([1, 6, 6, 1, 6])
  roll(game, 0, [0], () => 0.5)
  expect(game.rolls).toBe(3)
  expect(() => roll(game, 0, [], () => 0)).toThrow()
})

test('score previews cover face values, matching sets, runs, and the open category', () => {
  expect(scoresFor([2, 2, 2, 6, 6])).toEqual({
    ones: 0,
    twos: 6,
    threes: 0,
    fours: 0,
    fives: 0,
    sixes: 12,
    triple: 18,
    quadruple: 0,
    house: 25,
    shortRun: 0,
    longRun: 0,
    fiveKind: 0,
    open: 18,
  })
  expect(scoresFor([6, 6, 6, 6, 6])).toMatchObject({
    triple: 30,
    quadruple: 30,
    house: 0,
    fiveKind: 50,
    open: 30,
  })
  expect(scoresFor([1, 2, 2, 3, 4])).toMatchObject({ shortRun: 30, longRun: 0 })
  expect(scoresFor([2, 3, 4, 5, 6])).toMatchObject({
    shortRun: 30,
    longRun: 40,
  })
})

test('scoring locks one category, rotates seats, and ends after each card is filled', () => {
  const game = deal(3)
  expect(() => score(game, 0, 'ones')).toThrow()
  for (const category of Object.keys(categoryLabels) as Category[]) {
    for (let seat = 0; seat < 3; seat++) {
      expect(game.turn).toBe(seat)
      roll(game, seat, [], () => 0)
      expect(() => score(game, (seat + 1) % 3, category)).toThrow()
      if (category !== 'ones') expect(() => score(game, seat, 'ones')).toThrow()
      expect(() => score(game, seat, 'toString' as Category)).toThrow()
      score(game, seat, category)
      expect(game.dice).toEqual([])
      expect(game.rolls).toBe(0)
    }
  }
  expect(game.cards[0].scores.twos).toBe(0)
  expect(pipFinished(game)).toBe(true)
  expect(() => roll(game, 0, [], () => 0)).toThrow()
})

test('the totals include the upper threshold and repeat five-of-a-kind bonuses', () => {
  const game = deal(2)
  roll(game, 0, [], () => 0.9)
  score(game, 0, 'fiveKind')
  roll(game, 1, [], () => 0.9)
  score(game, 1, 'ones')
  roll(game, 0, [], () => 0.9)
  score(game, 0, 'sixes')
  expect(cardTotals(game.cards[0])).toEqual({
    upper: 30,
    upperBonus: 0,
    repeatBonus: 100,
    total: 180,
  })
  game.cards[0].scores = { ...game.cards[0].scores, fives: 20, fours: 12 }
  expect(cardTotals(game.cards[0]).upperBonus).toBe(0)
  game.cards[0].scores.ones = 1
  expect(cardTotals(game.cards[0])).toEqual({
    upper: 63,
    upperBonus: 35,
    repeatBonus: 100,
    total: 248,
  })
  expect(cardTotals(game.cards[1]).repeatBonus).toBe(0)
})
