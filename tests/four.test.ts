import { expect, test } from 'vitest'
import { drop, newBoard } from '../worker/games/four/rules'

test('a column fills from the bottom and rejects out-of-turn moves', () => {
  const game = newBoard()
  expect(() => drop(game, 1, 3)).toThrow()
  drop(game, 0, 3)
  drop(game, 1, 3)
  expect(game.board.map((row) => row[3])).toEqual([
    null,
    null,
    null,
    null,
    1,
    0,
  ])
})

test('four adjacent pieces win and end the round', () => {
  const game = newBoard()
  for (const [index, column] of [0, 0, 1, 1, 2, 2, 3].entries())
    drop(game, index % 2, column)
  expect(game.result).toEqual({ winner: 0 })
  expect(() => drop(game, 1, 4)).toThrow()
})

test('a full board without a winner is a draw', () => {
  const game = newBoard()
  const columns = [
    0, 6, 5, 3, 3, 5, 5, 1, 4, 0, 4, 3, 3, 1, 1, 5, 0, 0, 6, 4, 0, 6, 2, 1, 4,
    1, 5, 1, 6, 5, 0, 2, 2, 6, 6, 3, 3, 4, 4, 2, 2, 2,
  ]
  for (const column of columns) drop(game, game.turn, column)
  expect(game.result).toEqual({ winner: null })
})
