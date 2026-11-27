export const suit = (card: number) => Math.floor(card / 13)

export function dealFourHands() {
  const deck = Array.from({ length: 52 }, (_, card) => card)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return Array.from({ length: 4 }, (_, seat) =>
    deck.slice(seat * 13, (seat + 1) * 13).sort((a, b) => a - b),
  )
}
