export const cardSuits = ['clubs', 'diamonds', 'hearts', 'spades'] as const

export function cardLabel(card: number) {
  const rank = card % 13
  return (
    (rank < 9 ? rank + 2 : ['Jack', 'Queen', 'King', 'Ace'][rank - 9]) +
    ' of ' +
    cardSuits[Math.floor(card / 13)]
  )
}

export function cardText(card: number) {
  const face = card % 13
  return (
    (face < 9 ? face + 2 : ['J', 'Q', 'K', 'A'][face - 9]) +
    ['♣', '♦', '♥', '♠'][Math.floor((card % 52) / 13)]
  )
}
