import {
  categoryLabels,
  upperLabels,
  type PipView,
  type Category,
  type ScoreCard,
} from '../../../shared/games/pip-rally'

export type PipGame = {
  cards: ScoreCard[]
  turn: number
  dice: number[]
  rolls: number
}

export function deal(players: number): PipGame {
  return {
    cards: Array.from({ length: players }, () => ({
      scores: {},
      repeatBonus: 0,
    })),
    turn: 0,
    dice: [],
    rolls: 0,
  }
}

export function roll(
  game: PipGame,
  seat: number,
  hold: number[],
  random = Math.random,
) {
  if (seat !== game.turn || game.rolls >= 3 || pipFinished(game))
    throw Error('You cannot roll now.')
  if (
    !Array.isArray(hold) ||
    hold.length > 5 ||
    new Set(hold).size !== hold.length ||
    !hold.every(
      (index) =>
        Number.isInteger(index) && index >= 0 && index < game.dice.length,
    )
  )
    throw Error('Choose dice from the current roll.')
  game.dice = Array.from({ length: 5 }, (_, index) =>
    hold.includes(index) ? game.dice[index] : 1 + Math.floor(random() * 6),
  )
  game.rolls++
}

export function scoresFor(dice: number[]): Record<Category, number> {
  const counts = Array<number>(6).fill(0)
  for (const die of dice) counts[die - 1]++
  const sum = dice.reduce((total, die) => total + die, 0)
  const most = Math.max(...counts)
  const hasRun = (length: number) =>
    counts.some(
      (_, start) =>
        start + length <= counts.length &&
        counts.slice(start, start + length).every(Boolean),
    )

  return {
    ones: counts[0],
    twos: counts[1] * 2,
    threes: counts[2] * 3,
    fours: counts[3] * 4,
    fives: counts[4] * 5,
    sixes: counts[5] * 6,
    triple: most >= 3 ? sum : 0,
    quadruple: most >= 4 ? sum : 0,
    house: counts.includes(3) && counts.includes(2) ? 25 : 0,
    shortRun: hasRun(4) ? 30 : 0,
    longRun: hasRun(5) ? 40 : 0,
    fiveKind: most === 5 ? 50 : 0,
    open: sum,
  }
}

export function pipFinished(game: PipGame) {
  return game.cards.every(
    (card) =>
      Object.keys(card.scores).length === Object.keys(categoryLabels).length,
  )
}

export function score(game: PipGame, seat: number, category: Category) {
  if (seat !== game.turn || !game.rolls)
    throw Error('Roll before choosing a score.')
  const card = game.cards[seat]
  if (
    typeof category !== 'string' ||
    !Object.hasOwn(categoryLabels, category) ||
    Object.hasOwn(card.scores, category)
  )
    throw Error('Choose an unused category.')

  const scores = scoresFor(game.dice)
  if (card.scores.fiveKind === 50 && scores.fiveKind === 50)
    card.repeatBonus += 100
  card.scores[category] = scores[category]
  game.turn = (seat + 1) % game.cards.length
  game.dice = []
  game.rolls = 0
}

export function cardTotals(card: ScoreCard) {
  const upper = (Object.keys(upperLabels) as Category[]).reduce(
    (total, face) => total + (card.scores[face] ?? 0),
    0,
  )
  const upperBonus = upper >= 63 ? 35 : 0
  const base = Object.values(card.scores).reduce(
    (total, value) => total + value,
    0,
  )
  return {
    upper,
    upperBonus,
    repeatBonus: card.repeatBonus,
    total: base + upperBonus + card.repeatBonus,
  }
}

export function pipView(game: PipGame): PipView {
  return {
    dice: game.dice,
    rolls: game.rolls,
    cards: game.cards.map((card) => ({
      scores: card.scores,
      ...cardTotals(card),
    })),
    previews: game.rolls ? scoresFor(game.dice) : {},
  }
}
