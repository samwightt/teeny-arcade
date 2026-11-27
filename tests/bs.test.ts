import { expect, test } from 'vitest'
import { bsView, dealBs, declare, respond } from '../worker/games/bs/hand'

test('four players get private cards and the first one declares aces face down', () => {
  const game = dealBs()
  expect(new Set(game.hands.flat()).size).toBe(52)
  expect(game.hands.map((hand) => hand.length)).toEqual([13, 13, 13, 13])
  const cards = game.hands[0].slice(0, 2)
  expect(() => declare(game, 1, [game.hands[1][0]])).toThrow()
  expect(() => declare(game, 0, [cards[0], cards[0]])).toThrow()
  declare(game, 0, cards)
  const view = bsView(game, 1)
  expect(view.hand).toEqual(game.hands[1])
  expect(view.counts).toEqual([11, 13, 13, 13])
  expect(view.play).toMatchObject({ seat: 0, rank: 1, count: 2 })
  expect(view.play).not.toHaveProperty('cards')
  expect(view).not.toHaveProperty('pile')
})

test('only opponents may pass and the last pass advances the rank and seat', () => {
  const game = dealBs()
  game.rank = 13
  declare(game, 0, game.hands[0].slice(0, 1))
  const id = game.play!.id
  expect(() => respond(game, 0, id, 'pass')).toThrow()
  respond(game, 1, id, 'pass')
  expect(bsView(game, 1).canRespond).toBe(false)
  expect(bsView(game, 2).canRespond).toBe(true)
  expect(() => respond(game, 1, id, 'pass')).toThrow()
  respond(game, 2, id, 'pass')
  expect(game.turn).toBe(0)
  respond(game, 3, id, 'pass')
  expect(game.turn).toBe(1)
  expect(game.rank).toBe(1)
  expect(game.play).toBeUndefined()
  expect(game.pile).toHaveLength(1)
})

test('a challenge reveals only the last play and gives the whole pile to the loser', () => {
  const game = dealBs()
  game.hands = [[0, 4], [13, 5], [6], [7]]
  game.pile = [8, 9]
  declare(game, 0, [0])
  respond(game, 2, game.play!.id, 'challenge')
  expect(game.hands[0]).toEqual([4, 8, 9, 0])
  expect(bsView(game, 3).reveal).toMatchObject({
    cards: [0],
    pickup: 0,
    truthful: false,
  })
  expect(game.pile).toEqual([])
  declare(game, 1, [13])
  respond(game, 2, game.play!.id, 'challenge')
  expect(game.hands[2]).toEqual([6, 13])
  expect(bsView(game, 3).reveal).toMatchObject({
    cards: [13],
    pickup: 2,
    truthful: true,
  })
})

test('the final play can win only after all passes or a failed challenge', () => {
  const passing = dealBs()
  passing.hands[0] = [0]
  declare(passing, 0, [0])
  for (const seat of [1, 2]) respond(passing, seat, passing.play!.id, 'pass')
  expect(passing.winner).toBeUndefined()
  respond(passing, 3, passing.play!.id, 'pass')
  expect(passing.winner).toBe(0)

  const lie = dealBs()
  lie.hands[0] = [0]
  declare(lie, 0, [0])
  respond(lie, 2, lie.play!.id, 'challenge')
  expect(lie.winner).toBeUndefined()
  expect(lie.hands[0]).toEqual([0])

  const truth = dealBs()
  truth.hands[0] = [12]
  declare(truth, 0, [12])
  respond(truth, 2, truth.play!.id, 'challenge')
  expect(truth.winner).toBe(0)
  expect(() => declare(truth, truth.turn, [12])).toThrow()
})
