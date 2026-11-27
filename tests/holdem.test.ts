import { expect, test } from 'vitest'
import {
  act,
  dealHoldem,
  holdemView,
  replayHoldem,
} from '../worker/games/holdem/hand'
import { settlePots } from '../worker/games/holdem/pots'
import { bestHand } from '../worker/games/holdem/rank'

test('Hold’em ranks the best five of seven cards, including an ace-low straight', () => {
  const wheel = bestHand([12, 13, 27, 41, 3, 18, 33])
  const sixHigh = bestHand([13, 27, 41, 3, 17, 49, 12])
  expect(wheel.label).toBe('Straight')
  expect(sixHigh.value).toBeGreaterThan(wheel.value)
  expect(bestHand([12, 25, 38, 11, 24, 37, 7]).label).toBe('Full house')
  expect(bestHand([8, 9, 10, 11, 12, 25, 51]).label).toBe('Straight flush')
  expect(bestHand([12, 25, 38, 51, 10, 3, 5]).value).toBeGreaterThan(
    bestHand([12, 25, 38, 51, 9, 3, 5]).value,
  )
})

test('side pots exclude shorter all-ins, split ties, and award odd chips left of the button', () => {
  expect(settlePots([5, 9, 9, 4], [9, 6, 1, null], 0).payouts).toEqual([
    19, 8, 0, 0,
  ])
  expect(settlePots([5, 5, 9, 4], [8, 8, 5, null], 0)).toEqual({
    payouts: [9, 10, 4, 0],
    pots: [
      { chips: 16, winners: [1, 0] },
      { chips: 3, winners: [1, 0] },
    ],
    refunds: [{ seat: 2, chips: 4 }],
  })
})

test('four funded seats receive private cards and post blinds before the first action', () => {
  const game = dealHoldem([100, 100, 100, 100])
  expect(game.button).toBe(0)
  expect(game.turn).toBe(3)
  expect(game.players.map((player) => player.stack)).toEqual([100, 99, 98, 100])
  const views = [0, 1, 2, 3].map((seat) => holdemView(game, seat))
  expect(views.every((view) => view.hole.length === 2 && view.pot === 3)).toBe(
    true,
  )
  expect(new Set(views.flatMap((view) => view.hole)).size).toBe(8)
  expect(views[0]).not.toHaveProperty('deck')
  expect(
    views[0].players.every((player) => !Object.hasOwn(player, 'hole')),
  ).toBe(true)
})

test('valid raises, calls, folds and checks advance through all betting streets', () => {
  const game = dealHoldem([100, 100, 100, 100])
  expect(() => act(game, 0, { kind: 'call' })).toThrow()
  expect(() => act(game, 3, { kind: 'raise', to: 3 })).toThrow()
  act(game, 3, { kind: 'raise', to: 6 })
  act(game, 0, { kind: 'call' })
  act(game, 1, { kind: 'fold' })
  act(game, 2, { kind: 'call' })
  expect(game.board).toHaveLength(3)
  expect(game.turn).toBe(2)
  for (const boardLength of [4, 5, 5]) {
    for (const seat of [2, 3, 0]) act(game, seat, { kind: 'call' })
    expect(game.board).toHaveLength(boardLength)
  }
  expect(game.result?.kind).toBe('showdown')
  expect(game.result?.revealed[1]).toBeNull()
  expect(game.players.reduce((sum, player) => sum + player.stack, 0)).toBe(400)
})

test('a short all-in cannot reopen a raise and all-in streets create separate pots', () => {
  const game = dealHoldem([100, 7, 20, 100])
  act(game, 3, { kind: 'raise', to: 6 })
  act(game, 0, { kind: 'call' })
  act(game, 1, { kind: 'raise', to: 7 })
  act(game, 2, { kind: 'call' })
  expect(() => act(game, 3, { kind: 'raise', to: 11 })).toThrow()
  act(game, 3, { kind: 'call' })
  act(game, 0, { kind: 'call' })
  expect(game.turn).toBe(2)
  act(game, 2, { kind: 'raise', to: 13 })
  act(game, 3, { kind: 'raise', to: 93 })
  act(game, 0, { kind: 'call' })
  expect(game.board).toHaveLength(5)
  expect(game.result?.pots.map((pot) => pot.chips)).toEqual([28, 39, 160])
  expect(game.players.reduce((sum, player) => sum + player.stack, 0)).toBe(227)
})

test('the next hand carries play stacks and moves the button past empty seats', () => {
  const game = dealHoldem([100, 0, 100, 100])
  expect(game.turn).toBe(0)
  act(game, 0, { kind: 'fold' })
  act(game, 2, { kind: 'fold' })
  expect(game.result?.kind).toBe('fold')
  expect(game.result?.revealed).toEqual([null, null, null, null])
  const next = replayHoldem(game)
  expect(next.button).toBe(2)
  expect(next.players[1].hole).toEqual([])
  expect(next.players.map((player) => player.stack + player.committed)).toEqual(
    [100, 0, 99, 101],
  )
})
