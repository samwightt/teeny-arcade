import { expect, test } from 'vitest'
import { recordScore, scoreContract } from '../worker/games/bridge/scoring'

test('made contracts score contracted tricks below the line and premiums above', () => {
  expect(
    scoreContract(
      { level: 2, strain: 4, declarer: 0, multiplier: 1 },
      9,
      false,
    ),
  ).toMatchObject({ team: 0, below: 70, above: 30, difference: 1 })
  expect(
    scoreContract(
      { level: 4, strain: 3, declarer: 1, multiplier: 2 },
      11,
      true,
    ),
  ).toMatchObject({ team: 1, below: 240, above: 250, difference: 1 })
  expect(
    scoreContract(
      { level: 6, strain: 2, declarer: 0, multiplier: 4 },
      12,
      false,
    ),
  ).toMatchObject({ team: 0, below: 720, above: 600, difference: 0 })
})

test('undertricks award defenders the vulnerability and doubling penalty above the line', () => {
  const base = { level: 4, strain: 3, declarer: 0 }
  expect(scoreContract({ ...base, multiplier: 1 }, 8, false)).toEqual({
    team: 1,
    below: 0,
    above: 100,
    difference: -2,
  })
  expect(scoreContract({ ...base, multiplier: 2 }, 6, false)).toEqual({
    team: 1,
    below: 0,
    above: 800,
    difference: -4,
  })
  expect(scoreContract({ ...base, multiplier: 4 }, 7, true)).toEqual({
    team: 1,
    below: 0,
    above: 1600,
    difference: -3,
  })
})

test('100 below wins a game and a second game awards the rubber bonus', () => {
  const ledger = { below: [60, 40], games: [0, 0], totals: [60, 90] }
  expect(
    recordScore(ledger, { team: 0, below: 40, above: 0, difference: 0 }),
  ).toMatchObject({ gameWon: 0, rubberBonus: 0, winners: [] })
  expect(ledger).toEqual({ below: [0, 0], games: [1, 0], totals: [100, 90] })
  expect(
    recordScore(ledger, { team: 0, below: 100, above: 0, difference: 0 }),
  ).toMatchObject({ gameWon: 0, rubberBonus: 700, winners: [0] })
  expect(ledger.totals).toEqual([900, 90])
})
