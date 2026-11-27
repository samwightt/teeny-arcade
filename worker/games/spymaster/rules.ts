import {
  spyPalette,
  spyTeam,
  type TeamColor,
  type TeamColors,
  type Clue,
  type SpyAction,
  type SpyCard,
  type SpyKind,
  type SpyResult,
  type SpyView,
  type SpyTeam,
} from '../../../shared/games/spymaster'
import { words } from './words'

export type SpyGame = {
  cards: SpyCard[]
  team: SpyTeam
  clue?: Clue
  result?: SpyResult
  colors: TeamColors
}

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[other]] = [items[other], items[i]]
  }
  return items
}

export function dealSpymaster(
  colors: TeamColors = { yellow: 'yellow', green: 'green' },
): SpyGame {
  const kinds = shuffle<SpyKind>([
    ...Array<SpyKind>(9).fill('yellow'),
    ...Array<SpyKind>(8).fill('green'),
    ...Array<SpyKind>(7).fill('neutral'),
    'kill',
  ])
  const cards = shuffle([...words])
    .slice(0, kinds.length)
    .map((word, i) => ({
      word,
      kind: kinds[i],
      revealed: false,
    }))
  return { cards, team: 'yellow', colors: { ...colors } }
}

export function spyView(game: SpyGame, seat: number): SpyView {
  const lead = seat < 2
  return {
    lead,
    team: game.team,
    ownTeam: spyTeam(seat),
    canClue: canClue(game, seat),
    canColor: seat === 0,
    canEnd: canGuess(game, seat) && game.clue!.remaining <= game.clue!.number,
    colors: game.colors,
    clue: game.clue,
    result: game.result,
    canGuess: canGuess(game, seat),
    cards: game.cards.map(({ word, kind, revealed }) => ({
      word,
      revealed,
      kind: lead || revealed ? kind : undefined,
    })),
  }
}

function canGuess(game: SpyGame, seat: number) {
  return (
    !game.result &&
    seat >= 2 &&
    game.team === spyTeam(seat) &&
    game.clue !== undefined
  )
}

function canClue(game: SpyGame, seat: number) {
  return !game.result && seat < 2 && game.team === spyTeam(seat) && !game.clue
}

export function giveClue(
  game: SpyGame,
  seat: number,
  clue: string,
  number: number,
) {
  if (!canClue(game, seat)) throw Error('Wait for your clue turn.')
  const word = typeof clue === 'string' ? clue.trim().normalize('NFKC') : ''
  if (
    !/^\p{L}{1,24}$/u.test(word) ||
    game.cards.some((card) => card.word.toLowerCase() === word.toLowerCase())
  )
    throw Error('Use one word that is not on the grid.')
  if (!Number.isInteger(number) || number < 1 || number > 9)
    throw Error('Enter a number from 1 to 9.')
  game.clue = { word, number, remaining: number + 1 }
}

function otherTeam(team: SpyTeam): SpyTeam {
  return team === 'yellow' ? 'green' : 'yellow'
}

function nextTurn(game: SpyGame) {
  game.team = otherTeam(game.team)
  game.clue = undefined
}

export function guess(game: SpyGame, seat: number, index: number) {
  const card = Number.isInteger(index) ? game.cards[index] : undefined
  if (!canGuess(game, seat) || !card || card.revealed)
    throw Error('Choose an unrevealed word on your guess turn.')
  card.revealed = true
  if (card.kind === 'kill') {
    game.result = { winner: otherTeam(game.team), reason: 'kill' }
    return
  }
  if (
    card.kind !== 'neutral' &&
    game.cards.every((other) => other.kind !== card.kind || other.revealed)
  ) {
    game.result = { winner: card.kind, reason: 'targets' }
    return
  }
  game.clue!.remaining--
  if (card.kind !== game.team || game.clue!.remaining === 0) nextTurn(game)
}

export function endTurn(game: SpyGame, seat: number) {
  if (!canGuess(game, seat) || game.clue!.remaining > game.clue!.number)
    throw Error('Guess at least one word first.')
  nextTurn(game)
}

export function setColor(
  game: SpyGame,
  seat: number,
  team: SpyTeam,
  color: TeamColor,
) {
  if (
    seat !== 0 ||
    (team !== 'green' && team !== 'yellow') ||
    typeof color !== 'string' ||
    !Object.hasOwn(spyPalette, color) ||
    color === game.colors[otherTeam(team)]
  )
    throw Error('Choose a distinct team color.')
  game.colors[team] = color
}

export function applySpyAction(game: SpyGame, seat: number, action: SpyAction) {
  switch (action.type) {
    case 'spy-clue':
      return giveClue(game, seat, action.word, action.number)
    case 'spy-guess':
      return guess(game, seat, action.index)
    case 'spy-end':
      return endTurn(game, seat)
    case 'spy-color':
      return setColor(game, seat, action.team, action.color)
  }
}
