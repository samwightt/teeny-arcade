import { expect, test } from 'vitest'
import {
  dealSpymaster,
  endTurn,
  giveClue,
  guess,
  setColor,
  spyView,
} from '../worker/games/spymaster/rules'

test('only the two leads receive the full key for a fixed grid of unique words', () => {
  const game = dealSpymaster()
  expect(game.cards).toHaveLength(25)
  expect(new Set(game.cards.map((card) => card.word)).size).toBe(25)
  expect(game.cards.map((card) => card.kind).sort()).toEqual(
    [
      ...Array(9).fill('yellow'),
      ...Array(8).fill('green'),
      ...Array(7).fill('neutral'),
      'kill',
    ].sort(),
  )
  const views = [0, 1, 2, 3].map((seat) => spyView(game, seat))
  expect(views[0].cards).toEqual(views[1].cards)
  expect(views[2].cards).toEqual(views[3].cards)
  expect(views[2].cards.map((card) => card.word)).toEqual(
    views[0].cards.map((card) => card.word),
  )
  expect(views[2].cards.every((card) => card.kind === undefined)).toBe(true)
})

test('only the current lead can give a single-word clue and number', () => {
  const game = dealSpymaster()
  expect(() => giveClue(game, 1, 'Journey', 2)).toThrow()
  expect(() => giveClue(game, 2, 'Journey', 2)).toThrow()
  expect(() => giveClue(game, 0, 'long journey', 2)).toThrow()
  expect(() => giveClue(game, 0, game.cards[0].word.toLowerCase(), 2)).toThrow()
  expect(() => giveClue(game, 0, 'Journey', 1.5)).toThrow()
  giveClue(game, 0, ' Journey ', 2)
  expect(spyView(game, 2)).toMatchObject({
    clue: { word: 'Journey', number: 2 },
    canGuess: true,
  })
  expect(spyView(game, 0).canGuess).toBe(false)
  expect(() => giveClue(game, 0, 'Travel', 1)).toThrow()
})

test('guessing reveals a card in place and a neutral or missed team ends the turn', () => {
  const game = dealSpymaster()
  const indices = (kind: string) =>
    game.cards.flatMap((card, i) => (card.kind === kind ? [i] : []))
  giveClue(game, 0, 'Journey', 1)
  expect(() => guess(game, 3, indices('yellow')[0])).toThrow()
  expect(() => endTurn(game, 2)).toThrow()
  guess(game, 2, indices('yellow')[0])
  expect(spyView(game, 3).cards[indices('yellow')[0]]).toMatchObject({
    revealed: true,
    kind: 'yellow',
  })
  expect(spyView(game, 2).clue?.remaining).toBe(1)
  endTurn(game, 2)
  giveClue(game, 1, 'Travel', 2)
  guess(game, 3, indices('neutral')[0])
  expect(game.team).toBe('yellow')
  giveClue(game, 0, 'Wandering', 2)
  guess(game, 2, indices('green')[0])
  expect(game.team).toBe('green')
  expect(game.clue).toBeUndefined()
})

test('all team words win and the kill card immediately loses for the guessing team', () => {
  const cleared = dealSpymaster()
  giveClue(cleared, 0, 'Journey', 9)
  for (const [i, card] of cleared.cards.entries())
    if (card.kind === 'yellow') guess(cleared, 2, i)
  expect(cleared.result).toEqual({ winner: 'yellow', reason: 'targets' })
  expect(
    spyView(cleared, 2)
      .cards.filter((card) => !card.revealed)
      .every((card) => card.kind === undefined),
  ).toBe(true)

  const killed = dealSpymaster()
  giveClue(killed, 0, 'Journey', 1)
  guess(
    killed,
    2,
    killed.cards.findIndex((card) => card.kind === 'kill'),
  )
  expect(killed.result).toEqual({ winner: 'green', reason: 'kill' })
  expect(spyView(killed, 2).canGuess).toBe(false)
  expect(() => giveClue(killed, 1, 'Travel', 1)).toThrow()
})

test('the host can change distinct team colors without changing the key', () => {
  const game = dealSpymaster()
  const before = spyView(game, 0).cards
  expect(spyView(game, 2).colors).toEqual({ yellow: 'yellow', green: 'green' })
  expect(() => setColor(game, 1, 'yellow', 'purple')).toThrow()
  expect(() => setColor(game, 0, 'yellow', 'green')).toThrow()
  setColor(game, 0, 'yellow', 'purple')
  expect(spyView(game, 0).cards).toEqual(before)
  expect(spyView(game, 3).colors.yellow).toBe('purple')
  expect(spyView(dealSpymaster(game.colors), 0).colors.yellow).toBe('purple')
})
