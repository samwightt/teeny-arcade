import { expect, test } from 'vitest'
import {
  claim,
  dealMahjong,
  discard,
  kong,
  mahjongView,
  win,
} from '../worker/games/mahjong/hand'

test('East gets fourteen tiles and seated views reveal only their own concealed tiles', () => {
  const game = dealMahjong()
  expect(game.turn).toBe(0)
  expect(game.hands.map((hand) => hand.length)).toEqual([14, 13, 13, 13])
  expect(game.wall).toHaveLength(83)
  const allTiles = [...game.wall, ...game.hands.flat()]
  expect(allTiles).toHaveLength(136)
  for (let tile = 0; tile < 34; tile++)
    expect(allTiles.filter((value) => value === tile)).toHaveLength(4)
  const view = mahjongView(game, 2)
  expect(view.hand).toEqual(game.hands[2])
  expect(view.counts).toEqual([14, 13, 13, 13])
  expect(view.remaining).toBe(83)
  expect(view).not.toHaveProperty('hands')
  expect(view).not.toHaveProperty('wall')
})

test('an unclaimed discard draws for the next seat or ends the hand at an empty wall', () => {
  const game = dealMahjong()
  game.hands = [[0], [], [], []]
  game.wall = [19]
  expect(() => discard(game, 1, 0)).toThrow()
  expect(() => discard(game, 0, 20)).toThrow()
  discard(game, 0, 0)
  expect(game.discards).toEqual([[0], [], [], []])
  expect(game.hands[1]).toEqual([19])
  expect(game.turn).toBe(1)
  discard(game, 1, 19)
  expect(game.result).toEqual({ kind: 'draw' })
})

test('a later pung beats the next seat’s chow without exposing either unchosen hand', () => {
  const game = dealMahjong()
  game.hands = [[2], [0, 1, 20], [2, 2, 21], [33]]
  game.wall = [18]
  discard(game, 0, 2)
  const offer = game.offer!.id
  expect(mahjongView(game, 1).claims).toContainEqual({
    id: 'chow-0',
    tiles: [0, 1, 2],
  })
  expect(mahjongView(game, 3).claims).toEqual([])
  expect(() => claim(game, 3, offer, 'pung')).toThrow()
  claim(game, 1, offer, 'chow-0')
  expect(game.discards[0]).toEqual([2])
  expect(mahjongView(game, 1).claims).toEqual([])
  claim(game, 2, offer, 'pung')
  expect(game.turn).toBe(2)
  expect(game.discards[0]).toEqual([])
  expect(game.melds[2]).toEqual([{ kind: 'pung', tiles: [2, 2, 2], from: 0 }])
  expect(game.hands[1]).toEqual([0, 1, 20])
  expect(game.hands[2]).toEqual([21])
  expect(game.wall).toEqual([18])
})

test('discard wins beat melds, with the closest winning seat taking the points even at zero fan', () => {
  const game = dealMahjong()
  game.discardCount = 3
  game.hands = [
    [29],
    [29, 29, 20],
    [5, 6, 7, 11, 12, 13, 28, 28, 28, 29],
    [5, 6, 7, 11, 12, 13, 28, 28, 28, 29],
  ]
  game.melds[2] = [{ kind: 'chow', tiles: [0, 1, 2], from: 1 }]
  game.melds[3] = [{ kind: 'chow', tiles: [0, 1, 2], from: 1 }]
  discard(game, 0, 29)
  const offer = game.offer!.id
  claim(game, 3, offer, 'win')
  claim(game, 1, offer, 'pung')
  expect(game.result).toBeUndefined()
  claim(game, 2, offer, 'win')
  expect(game.result).toMatchObject({
    kind: 'win',
    winner: 2,
    from: 0,
    method: 'discard',
    score: { fan: 0 },
    payments: [-4, 0, 4, 0],
  })
  expect(mahjongView(game, 0).result).toMatchObject({
    hand: [...game.hands[2], 29],
  })
})

test('only the current drawing seat can declare a self-drawn win', () => {
  const game = dealMahjong()
  game.hands = [[33], [5, 6, 7, 11, 12, 13, 28, 28, 28, 29], [], []]
  game.melds[1] = [{ kind: 'chow', tiles: [0, 1, 2], from: 2 }]
  game.wall = [29, 15]
  discard(game, 0, 33)
  expect(mahjongView(game, 1).canWin).toBe(true)
  expect(mahjongView(game, 2).canWin).toBe(false)
  expect(() => win(game, 2)).toThrow()
  win(game, 1)
  expect(game.result).toMatchObject({
    kind: 'win',
    winner: 1,
    method: 'draw',
    score: { fan: 2 },
    payments: [-8, 24, -8, -8],
  })
})

test('a concealed kong and a called kong take replacements from the wall tail', () => {
  const game = dealMahjong()
  game.hands = [[3, 3, 3, 3, 31], [], [31, 31, 31, 17], []]
  game.wall = [7, 9, 12]
  expect(mahjongView(game, 0).kongs).toEqual([3])
  kong(game, 0, 3)
  expect(game.melds[0]).toEqual([{ kind: 'kong', tiles: [3, 3, 3, 3] }])
  expect(game.hands[0]).toEqual([12, 31])
  discard(game, 0, 31)
  claim(game, 2, game.offer!.id, 'kong')
  expect(game.melds[2]).toEqual([
    { kind: 'kong', tiles: [31, 31, 31, 31], from: 0 },
  ])
  expect(game.hands[2]).toEqual([9, 17])
  expect(game.turn).toBe(2)
  expect(game.wall).toEqual([7])
})

test('a promoted kong waits for a winning claim before taking a replacement', () => {
  const game = dealMahjong()
  game.discardCount = 4
  game.hands = [[2], [0, 1, 5, 6, 7, 11, 12, 13, 28, 28, 28, 29, 29], [], []]
  game.melds[0] = [{ kind: 'pung', tiles: [2, 2, 2], from: 2 }]
  game.wall = [7, 9]
  kong(game, 0, 2)
  expect(game.melds[0][0].kind).toBe('pung')
  expect(mahjongView(game, 1).claims).toEqual([{ id: 'win', tiles: [] }])
  claim(game, 1, game.offer!.id, 'win')
  expect(game.result).toMatchObject({
    kind: 'win',
    method: 'rob',
    winner: 1,
    from: 0,
  })
  expect(game.wall).toEqual([7, 9])
  expect(game.hands[0]).toEqual([])
})

test('the fourth called meld makes its discarder liable for a later self-draw', () => {
  const game = dealMahjong()
  game.discardCount = 8
  game.hands = [[11], [0, 1, 17, 3], [], []]
  game.melds[1] = [
    { kind: 'chow', tiles: [4, 5, 6], from: 3 },
    { kind: 'chow', tiles: [12, 13, 14], from: 0 },
    { kind: 'chow', tiles: [21, 22, 23], from: 2 },
  ]
  game.hands[0] = [2]
  game.wall = [10, 11, 12, 3, 22]
  discard(game, 0, 2)
  claim(game, 1, game.offer!.id, 'chow-0')
  discard(game, 1, 17)
  discard(game, 2, 10)
  discard(game, 3, 11)
  discard(game, 0, 12)
  win(game, 1)
  expect(game.result).toMatchObject({
    kind: 'win',
    winner: 1,
    payments: [-24, 24, 0, 0],
  })
})

test('the third called dragon set records its supplier as the liable seat', () => {
  const game = dealMahjong()
  game.hands = [[33], [], [33, 33, 4], []]
  game.melds[2] = [
    { kind: 'pung', tiles: [31, 31, 31], from: 1 },
    { kind: 'kong', tiles: [32, 32, 32, 32] },
  ]
  discard(game, 0, 33)
  claim(game, 2, game.offer!.id, 'pung')
  expect(game.liable[2]).toBe(0)
})

test('replay keeps table points and rotates the dealer and prevailing wind when due', () => {
  const first = dealMahjong()
  first.result = {
    kind: 'win',
    winner: 1,
    from: 0,
    method: 'discard',
    hand: [],
    score: { fan: 0, patterns: [] },
    payments: [-4, 4, 0, 0],
  }
  expect(mahjongView(first, 0).totals).toEqual([-4, 4, 0, 0])
  const next = dealMahjong(first)
  expect(next.turn).toBe(1)
  expect(next.hands.map((hand) => hand.length)).toEqual([13, 14, 13, 13])
  expect(mahjongView(next, 0).totals).toEqual([-4, 4, 0, 0])
  next.result = { kind: 'draw' }
  expect(dealMahjong(next).turn).toBe(1)
  first.dealer = 3
  expect(mahjongView(dealMahjong(first), 0).roundWind).toBe(1)
})

test('after a chow the next discard cannot swap the claimed end of that chow', () => {
  const game = dealMahjong()
  game.hands = [[0], [0, 1, 2, 3, 14], [], []]
  game.wall = [17]
  discard(game, 0, 0)
  claim(game, 1, game.offer!.id, 'chow-0')
  expect(mahjongView(game, 1).discardable).toEqual([14])
  expect(() => discard(game, 1, 0)).toThrow()
  expect(() => discard(game, 1, 3)).toThrow()
  discard(game, 1, 14)
  expect(game.turn).toBe(2)
})
