import { expect, test } from 'vitest'
import {
  dealHearts,
  pass,
  playHeart,
  legalHearts,
} from '../worker/games/hearts/rules'

test('deals 52 unique cards and passes three simultaneously to the left', () => {
  const game = dealHearts()
  const original = game.hands.map((hand) => [...hand])
  expect(new Set(original.flat()).size).toBe(52)
  pass(game, 0, original[0].slice(0, 3))
  expect(game.hands).toEqual(original)
  for (let seat = 1; seat < 4; seat++)
    pass(game, seat, original[seat].slice(0, 3))
  expect(game.hands[1]).toEqual(expect.arrayContaining(original[0].slice(0, 3)))
  expect(game.hands[game.turn]).toContain(0)
})

test('the opening trick begins with the two of clubs and players must follow suit', () => {
  const game = dealHearts()
  for (let seat = 0; seat < 4; seat++)
    pass(game, seat, game.hands[seat].slice(0, 3))
  expect(legalHearts(game, game.turn)).toEqual([0])
  expect(() =>
    playHeart(
      game,
      game.turn,
      game.hands[game.turn].find((card) => card !== 0)!,
    ),
  ).toThrow()
  playHeart(game, game.turn, 0)
  game.hands[game.turn] = [1, 13, 26, 49]
  expect(legalHearts(game, game.turn)).toEqual([1])
  game.hands[game.turn] = [13, 26, 49]
  expect(legalHearts(game, game.turn)).toEqual([13])
})

test('the winner leads the next trick and a moon gives all opponents 26 points', () => {
  const game = dealHearts()
  game.tricks = 12
  game.turn = 3
  game.broken = true
  game.scores = [22, 0, 0, 0]
  game.trick = [
    { seat: 0, card: 38 },
    { seat: 1, card: 26 },
    { seat: 2, card: 27 },
  ]
  game.hands = [[], [], [], [28]]
  playHeart(game, 3, 28)
  expect(game.turn).toBe(0)
  expect(game.scores).toEqual([0, 26, 26, 26])
  expect(game.trick).toEqual([])
  expect(game.tricks).toBe(13)
})
