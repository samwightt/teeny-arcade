export function clockwiseDistance(seat: number, button: number, seats: number) {
  return (seat - button + seats - 1) % seats
}

export function settlePots(
  contributions: number[],
  ranks: (number | null)[],
  button: number,
) {
  const payouts = contributions.map(() => 0)
  const pots: { chips: number; winners: number[] }[] = []
  const refunds: { seat: number; chips: number }[] = []
  const levels = [...new Set(contributions)]
    .filter(Boolean)
    .sort((a, b) => a - b)
  let previous = 0

  for (const level of levels) {
    const participants = contributions.flatMap((paid, seat) =>
      paid >= level ? [seat] : [],
    )
    const chips = (level - previous) * participants.length
    previous = level
    if (participants.length === 1) {
      const [seat] = participants
      payouts[seat] += chips
      refunds.push({ seat, chips })
      continue
    }

    const eligible = participants.filter((seat) => ranks[seat] !== null)
    const high = Math.max(...eligible.map((seat) => ranks[seat]!))
    const winners = eligible
      .filter((seat) => ranks[seat] === high)
      .sort(
        (a, b) =>
          clockwiseDistance(a, button, ranks.length) -
          clockwiseDistance(b, button, ranks.length),
      )
    const share = Math.floor(chips / winners.length)
    const odd = chips % winners.length
    winners.forEach((seat, index) => {
      payouts[seat] += share + Number(index < odd)
    })
    pots.push({ chips, winners })
  }

  return { payouts, pots, refunds }
}
