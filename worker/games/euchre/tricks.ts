import type { EuchrePlay } from '../../../shared/games/euchre'
import { suit } from '../trick-deck'

export function effectiveSuit(card: number, trump: number) {
  const printed = suit(card)
  return card % 13 === 9 && printed === 3 - trump ? trump : printed
}

export function follows(hand: number[], trick: EuchrePlay[], trump: number) {
  if (!trick.length) return hand
  const lead = effectiveSuit(trick[0].card, trump)
  const suited = hand.filter((card) => effectiveSuit(card, trump) === lead)
  return suited.length ? suited : hand
}

export function trickWinner(trick: EuchrePlay[], trump: number) {
  const lead = effectiveSuit(trick[0].card, trump)
  function weight(card: number) {
    const rank = card % 13
    const effective = effectiveSuit(card, trump)
    if (effective === trump) {
      if (rank === 9) return suit(card) === trump ? 100 : 99
      return 20 + rank
    }
    return effective === lead ? rank : -1
  }
  return trick.reduce((best, play) =>
    weight(play.card) > weight(best.card) ? play : best,
  ).seat
}
