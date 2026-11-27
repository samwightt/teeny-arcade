export type Seat = { hand: number[]; books: number[] }
export type Game = { seats: Seat[]; pond: number[]; turn: number }
export function deal(count: number, random = Math.random): Game {
  const pond = Array.from({ length: 52 }, (_, i) => Math.floor(i / 4) + 1)
  for (let i = 51; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pond[i], pond[j]] = [pond[j], pond[i]]
  }
  const seats = Array.from({ length: count }, () => ({
    hand: pond.splice(count === 2 ? -7 : -5),
    books: [],
  }))
  seats.forEach(collect)
  return { seats, pond, turn: 0 }
}
function collect(seat: Seat) {
  for (const rank of new Set(seat.hand))
    if (seat.hand.filter((r) => r === rank).length === 4) {
      seat.books.push(rank)
      seat.hand = seat.hand.filter((r) => r !== rank)
    }
}
export function ask(g: Game, actor: number, target: number, rank: number) {
  const me = g.seats[actor],
    other = g.seats[target]
  if (
    actor !== g.turn ||
    actor === target ||
    !Number.isInteger(target) ||
    !other?.hand.length ||
    !me?.hand.includes(rank)
  )
    throw Error('Invalid ask')
  const matches = other.hand.filter((r) => r === rank)
  other.hand = other.hand.filter((r) => r !== rank)
  me.hand.push(...matches)
  if (!matches.length) {
    const drawn = g.pond.pop()
    if (drawn) me.hand.push(drawn)
    if (drawn !== rank) g.turn = (actor + 1) % g.seats.length
  }
  collect(me)
  prepare(g)
  return matches.length
}
function prepare(g: Game) {
  for (let i = 0; i < g.seats.length; i++) {
    const seat = g.seats[g.turn]
    if (!seat.hand.length && g.pond.length) seat.hand.push(g.pond.pop()!)
    if (seat.hand.length) {
      if (!g.seats.some((s, i) => i !== g.turn && s.hand.length)) {
        // No legal target. Give the next seat a card so play can continue.
        const next = g.seats[(g.turn + 1) % g.seats.length]
        if (g.pond.length) next.hand.push(g.pond.pop()!)
      }
      return
    }
    g.turn = (g.turn + 1) % g.seats.length
  }
}

export function finished(g: Game) {
  return g.seats.every((s) => !s.hand.length) && !g.pond.length
}
