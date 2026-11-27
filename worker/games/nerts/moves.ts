import type { NertsHand } from './hand'

export function rank(card: number) {
  return (((card % 13) + 1) % 13) + 1
}

export function suitOf(card: number) {
  return Math.floor((card % 52) / 13)
}

function red(card: number) {
  return suitOf(card) === 1 || suitOf(card) === 2
}

function sources(game: NertsHand, seat: number) {
  const player = game.players[seat]
  const top = [player.nerts, player.waste].flatMap((pile) =>
    pile.length ? [{ pile, index: pile.length - 1, column: -1 }] : [],
  )
  return [
    ...top,
    ...player.work.flatMap((pile, column) =>
      pile.map((_, index) => ({ pile, index, column })),
    ),
  ]
}

export function optionsFor(game: NertsHand, seat: number) {
  if (game.result) return []
  const player = game.players[seat]
  return sources(game, seat).flatMap(({ pile, index, column }) => {
    const card = pile[index]
    const targets = player.work.flatMap((other, destination) => {
      if (column === destination) return []
      const top = other.at(-1)
      return top === undefined ||
        (red(card) !== red(top) && rank(card) + 1 === rank(top))
        ? ['work-' + destination]
        : []
    })
    if (index === pile.length - 1) {
      if (rank(card) === 1) targets.push('new-foundation')
      game.foundations.forEach((foundation, i) => {
        const top = foundation.at(-1)!
        if (suitOf(card) === suitOf(top) && rank(card) === rank(top) + 1)
          targets.push('foundation-' + i)
      })
    }
    return targets.length ? [{ card, targets }] : []
  })
}

export function moveCard(
  game: NertsHand,
  seat: number,
  card: number,
  destination: string,
) {
  const legal = optionsFor(game, seat).find((option) => option.card === card)
  if (!legal?.targets.includes(destination))
    throw Error('That card cannot move there.')
  const source = sources(game, seat).find(
    ({ pile, index }) => pile[index] === card,
  )!
  const moved = source.pile.splice(source.index)
  game.votes.fill(null)
  if (destination === 'new-foundation') game.foundations.push(moved)
  else if (destination.startsWith('foundation-'))
    game.foundations[Number(destination.slice(11))].push(...moved)
  else game.players[seat].work[Number(destination.slice(5))].push(...moved)
}
