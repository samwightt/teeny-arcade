export function cardLabel(card: number) {
  const rank = card % 13
  return (
    (rank < 9 ? rank + 2 : ['Jack', 'Queen', 'King', 'Ace'][rank - 9]) +
    ' of ' +
    ['clubs', 'diamonds', 'hearts', 'spades'][Math.floor(card / 13)]
  )
}
