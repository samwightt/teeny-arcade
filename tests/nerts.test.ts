import { expect, test } from 'vitest'
import {
  actNerts,
  callNerts,
  dealNerts,
  moveCard,
  nertsView,
  turnStock,
  voteStuck,
} from '../worker/games/nerts/hand'

test('each player gets a separate deck and sees only their own layout and public counts', () => {
  const game = dealNerts()
  for (const [seat, player] of game.players.entries()) {
    expect(player.nerts).toHaveLength(13)
    expect(player.work.map((pile) => pile.length)).toEqual([1, 1, 1, 1])
    expect(player.stock).toHaveLength(35)
    expect(
      new Set([...player.nerts, ...player.work.flat(), ...player.stock]).size,
    ).toBe(52)
    expect(player.stock.every((card) => Math.floor(card / 52) === seat)).toBe(
      true,
    )
    const view = nertsView(game, seat)
    expect(view.nertsTop).toBe(player.nerts.at(-1))
    expect(view.work).toEqual(player.work)
    expect(view.players).toEqual(
      Array.from({ length: 4 }, () => ({ remaining: 13, total: 0 })),
    )
    expect(view).not.toHaveProperty('stock')
  }
})

test('turning stock exposes the third card and recycles the waste in order', () => {
  const game = dealNerts()
  const player = game.players[0]
  player.stock = [4, 3, 2, 1, 0]
  turnStock(game, 0)
  expect(nertsView(game, 0)).toMatchObject({ wasteTop: 2, stockCount: 2 })
  turnStock(game, 0)
  expect(nertsView(game, 0)).toMatchObject({ wasteTop: 4, stockCount: 0 })
  turnStock(game, 0)
  expect(player.stock).toEqual([4, 3, 2, 1, 0])
  expect(nertsView(game, 0).wasteTop).toBeUndefined()
})

test('work piles accept descending alternating runs and reject an invalid move atomically', () => {
  const game = dealNerts()
  const player = game.players[0]
  player.work = [[6, 18], [20], [7], []]
  player.nerts = [11, 4]
  expect(() => moveCard(game, 0, 6, 'work-2')).toThrow()
  expect(player.work).toEqual([[6, 18], [20], [7], []])
  moveCard(game, 0, 6, 'work-1')
  moveCard(game, 0, 4, 'work-1')
  expect(player.work[1]).toEqual([20, 6, 18, 4])
  expect(nertsView(game, 0).nertsTop).toBe(11)
  expect(() => moveCard(game, 1, 4, 'work-1')).toThrow()
})

test('the first valid foundation move wins a conflict and the losing card stays put', () => {
  const game = dealNerts()
  game.players[0].nerts = [12]
  game.players[1].nerts = [52]
  game.players[2].nerts = [104]
  game.players[3].nerts = [157]
  expect(() => moveCard(game, 1, 52, 'new-foundation')).toThrow()
  moveCard(game, 0, 12, 'new-foundation')
  moveCard(game, 1, 52, 'foundation-0')
  expect(() => moveCard(game, 2, 104, 'foundation-0')).toThrow()
  expect(game.players[2].nerts).toEqual([104])
  moveCard(game, 3, 157, 'foundation-0')
  expect(nertsView(game, 2).foundations).toEqual([{ top: 157, count: 3 }])
})

test('Nerts scores deck ownership and remaining pile penalties, then carries the match total', () => {
  const game = dealNerts()
  game.players[0].nerts = []
  game.players[1].nerts = [60]
  game.players[2].nerts = [110, 111]
  game.players[3].nerts = [160, 161, 162]
  game.foundations = [[12, 52, 105, 158]]
  expect(() => callNerts(game, 1)).toThrow()
  callNerts(game, 0)
  expect(game.result).toMatchObject({
    caller: 0,
    scores: [1, -1, -3, -5],
    winners: [],
  })
  expect(() => moveCard(game, 1, 60, 'work-0')).toThrow()
  expect(
    nertsView(dealNerts(game), 0).players.map((player) => player.total),
  ).toEqual([1, -1, -3, -5])
  const end = dealNerts()
  end.players[0].total = 99
  end.players[0].nerts = []
  end.foundations = [[12, 0]]
  callNerts(end, 0)
  expect(end.result?.winners).toEqual([0])
  expect(
    nertsView(dealNerts(end), 0).players.map((player) => player.total),
  ).toEqual([0, 0, 0, 0])
})

test('the whole table can rotate stuck stock or unanimously score a blocked hand', () => {
  const game = dealNerts()
  game.players[0].stock = [4, 3, 2, 1, 0]
  turnStock(game, 0)
  for (let seat = 0; seat < 3; seat++) voteStuck(game, seat, 'rotate')
  expect(game.players[0].stock).toEqual([4, 3])
  voteStuck(game, 3, 'rotate')
  expect(game.players[0].stock).toEqual([0, 4, 3, 2, 1])
  expect(game.players[0].waste).toEqual([])
  for (let seat = 0; seat < 4; seat++) voteStuck(game, seat, 'end')
  expect(game.result).toEqual({
    caller: null,
    scores: [-26, -26, -26, -26],
    winners: [],
  })
})

test('independent seats can act from the same snapshot but a repeated local action is stale', () => {
  const game = dealNerts()
  const one = nertsView(game, 0)
  const two = nertsView(game, 1)
  actNerts(game, 0, one.round, one.sequence, { kind: 'stock' })
  actNerts(game, 1, two.round, two.sequence, { kind: 'stock' })
  expect(game.players.slice(0, 2).map((player) => player.waste.length)).toEqual(
    [3, 3],
  )
  expect(() =>
    actNerts(game, 0, one.round, one.sequence, { kind: 'stock' }),
  ).toThrow()
  const next = dealNerts()
  expect(() => actNerts(next, 0, one.round, 0, { kind: 'stock' })).toThrow()
})
