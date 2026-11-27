import { suit } from '../trick-deck'

const labels = [
  'High card',
  'Pair',
  'Two pair',
  'Three of a kind',
  'Straight',
  'Flush',
  'Full house',
  'Four of a kind',
  'Straight flush',
]

type Rank = { label: string; value: number }

function rankFive(cards: number[]): Rank {
  const ranks = cards.map((card) => (card % 13) + 2).sort((a, b) => b - a)
  const groups = [...new Set(ranks)]
    .map((rank) => ({
      rank,
      count: ranks.filter((value) => value === rank).length,
    }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank)
  const unique = groups.length === 5
  const flush = cards.every((card) => suit(card) === suit(cards[0]))
  const wheel = ranks.join(',') === '14,5,4,3,2'
  const straight =
    unique && ranks[0] - ranks[4] === 4 ? ranks[0] : wheel ? 5 : 0
  const [first, second] = groups

  function value(category: number, ranks: number[]): Rank {
    const encoded = Array.from(
      { length: 5 },
      (_, index) => ranks[index] ?? 0,
    ).reduce((score, rank) => score * 15 + rank, category)
    return { label: labels[category], value: encoded }
  }

  if (flush && straight) return value(8, [straight])
  if (first.count === 4) return value(7, [first.rank, second.rank])
  if (first.count === 3 && second.count === 2)
    return value(6, [first.rank, second.rank])
  if (flush) return value(5, ranks)
  if (straight) return value(4, [straight])
  const byGroup = groups.map((group) => group.rank)
  if (first.count === 3) return value(3, byGroup)
  if (first.count === 2 && second.count === 2) return value(2, byGroup)
  if (first.count === 2) return value(1, byGroup)
  return value(0, ranks)
}

export function bestHand(cards: number[]): Rank {
  if (cards.length === 5) return rankFive(cards)
  return cards
    .map((_, index) =>
      bestHand(cards.filter((_, position) => index !== position)),
    )
    .reduce((best, current) => (current.value > best.value ? current : best))
}
