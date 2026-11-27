import React from 'react'
import type { Snapshot } from '../../../shared/room-protocol'
function face(rank: number) {
  return (
    ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' } as Record<number, string>)[rank] ??
    String(rank)
  )
}
function Round({
  v,
  ask,
}: {
  v: Snapshot
  ask: (target: number, rank: number) => void
}) {
  if (v.phase === 'finished') {
    const score = Math.max(...v.books.map((b) => b.length))
    const winners = v.names.filter((_, i) => v.books[i].length === score)
    return (
      <section>
        <h2>Round complete</h2>
        <p>
          {winners.join(' and ')}{' '}
          {winners.length === 1 ? 'won with' : 'tied with'} {score} books.
        </p>
      </section>
    )
  }
  const ranks = [...new Set(v.hand)].sort((a, b) => a - b)
  return (
    <section>
      <h2>Go Fish</h2>
      <p role="status">{v.note}</p>
      <p>
        {v.turn === v.seat ? 'Your turn' : v.names[v.turn] + '’s turn'} ·{' '}
        {v.stock} cards in the pond
      </p>
      <h3>Your hand</h3>
      <div className="cards">
        {ranks.map((r) => (
          <span key={r}>
            {face(r)}
            <small>×{v.hand.filter((c) => c === r).length}</small>
          </span>
        ))}
      </div>
      {v.turn === v.seat && (
        <form
          className="actions"
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            ask(Number(data.get('target')), Number(data.get('rank')))
          }}
        >
          <label>
            Opponent
            <select name="target" aria-label="Opponent">
              {v.names.map((n, i) =>
                i !== v.seat && v.counts[i] > 0 ? (
                  <option value={i} key={i}>
                    {n}
                  </option>
                ) : null,
              )}
            </select>
          </label>
          <label>
            Rank
            <select name="rank" aria-label="Rank">
              {ranks.map((r) => (
                <option value={r} key={r}>
                  {face(r)}
                </option>
              ))}
            </select>
          </label>
          <button>Ask for cards</button>
        </form>
      )}
    </section>
  )
}

export function GoFishRound({
  view,
  ask,
}: {
  view: Snapshot
  ask: (target: number, rank: number) => void
}) {
  return (
    <>
      <Round key={view.revision} v={view} ask={ask} />
      <h3>Scoreboard</h3>
      {view.names.map((name, i) => (
        <p key={i}>
          {name} · {view.counts[i]} cards · {view.books[i].length} books{' '}
          {view.books[i].map(face).join(' ')}
        </p>
      ))}
    </>
  )
}
