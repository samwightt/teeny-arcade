import { test } from 'vitest'
import assert from 'node:assert/strict'
import * as fish from '../worker/games/go-fish/rules.ts'

test('a two-player deal gives seven cards each and leaves 38 in the pond', () => {
  const g = fish.deal(2, () => 0.37)
  assert.equal(g.pond.length, 38)
  for (const seat of g.seats)
    assert.equal(seat.hand.length + 4 * seat.books.length, 7)
})
test('four players get five each, and any dealt four of a kind is booked', () => {
  const g = fish.deal(4, () => 0)
  assert.equal(g.pond.length, 32)
  assert.ok(g.seats.every((s) => s.hand.length + 4 * s.books.length === 5))
  const ordered = fish.deal(4, () => 0.999999)
  for (const seat of ordered.seats)
    for (const rank of seat.hand)
      assert.ok(seat.hand.filter((r) => r === rank).length < 4)
})
test('asking moves every match, collects a book and retains the turn', () => {
  const g = {
    pond: [4],
    turn: 0,
    seats: [
      { hand: [1, 1, 2], books: [] },
      { hand: [1, 1, 3], books: [] },
    ],
  }
  fish.ask(g, 0, 1, 1)
  assert.deepEqual(g.seats, [
    { hand: [2], books: [1] },
    { hand: [3], books: [] },
  ])
  assert.equal(g.turn, 0)
})
test('failed ask draws one card and passes unless the draw matches', () => {
  for (const card of [1, 4]) {
    const g = {
      pond: [card],
      turn: 0,
      seats: [
        { hand: [1], books: [] },
        { hand: [2], books: [] },
      ],
    }
    fish.ask(g, 0, 1, 1)
    assert.deepEqual(g.seats[0].hand, [1, card])
    assert.equal(g.turn, card === 1 ? 0 : 1)
  }
})
test('illegal asks leave the table untouched', () => {
  for (const [actor, target, rank] of [
    [1, 0, 2],
    [0, 0, 1],
    [0, 2, 1],
    [0, 1, 8],
    [0, 1.5, 1],
  ]) {
    const g = {
      pond: [3],
      turn: 0,
      seats: [
        { hand: [1], books: [] },
        { hand: [2], books: [] },
      ],
    }
    const before = structuredClone(g)
    assert.throws(() => fish.ask(g, actor, target, rank), /Invalid ask/)
    assert.deepEqual(g, before)
  }
})
test('four-player rounds always reach thirteen books and preserve all cards after every ask', () => {
  for (let seed = 1; seed <= 20; seed++) {
    let state = seed
    const rand = () => (state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32
    const g = fish.deal(4, rand)
    let moves = 0
    while (g.seats.some((s) => s.hand.length) || g.pond.length) {
      assert.ok(++moves < 2000)
      const me = g.seats[g.turn]
      assert.ok(me.hand.length, 'empty active hand')
      const targets = g.seats
        .map((s, i) => (i !== g.turn && s.hand.length ? i : -1))
        .filter((i) => i >= 0)
      assert.ok(targets.length, 'no opponent with cards')
      fish.ask(
        g,
        g.turn,
        targets[Math.floor(rand() * targets.length)],
        me.hand[Math.floor(rand() * me.hand.length)],
      )
      assert.equal(
        g.pond.length +
          g.seats.reduce((n, s) => n + s.hand.length + 4 * s.books.length, 0),
        52,
      )
    }
    assert.equal(g.seats.flatMap((s) => s.books).length, 13)
  }
})
