import React, { useState } from 'react'
import type { SpadesView } from '../../../shared/room-protocol'
import { cardLabel } from '../card-label'

type Props = {
  view: SpadesView
  names: string[]
  seat: number
  turn: number
  bid: (value: number) => void
  play: (card: number) => void
}

export function SpadesRound({ view, names, seat, turn, bid, play }: Props) {
  const [value, setValue] = useState(1)
  const teams = [0, 1].map((i) => names[i] + ' & ' + names[i + 2])
  const bidding = view.bids.includes(null)
  const { scores } = view
  const status = scores
    ? scores[0] === scores[1]
      ? 'Teams tie.'
      : teams[scores[0] > scores[1] ? 0 : 1] + ' win.'
    : bidding
      ? turn === seat
        ? 'Your bid.'
        : names[turn] + ' is bidding.'
      : turn === seat
        ? 'Your turn.'
        : names[turn] + '’s turn.'

  return (
    <section>
      <h2>Spades</h2>
      <p role="status">{status}</p>
      {teams.map((team, i) => (
        <div key={i}>
          <h3>{team}</h3>
          {scores && <p>{scores[i]} points</p>}
          <ul>
            {[i, i + 2].map((player) => (
              <li key={player}>
                {names[player]} · Bid {view.bids[player] ?? 'pending'} ·{' '}
                {view.taken[player]} tricks
              </li>
            ))}
          </ul>
        </div>
      ))}
      {bidding && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            bid(value)
          }}
        >
          <label>
            Tricks to bid
            <select
              disabled={turn !== seat}
              value={value}
              onChange={(e) => setValue(Number(e.currentTarget.value))}
            >
              <option value={0}>Nil</option>
              {Array.from({ length: 13 }, (_, i) => (
                <option key={i + 1}>{i + 1}</option>
              ))}
            </select>
          </label>
          <button disabled={turn !== seat}>Submit bid</button>
        </form>
      )}
      {view.trick.length > 0 && (
        <p>
          Current trick ·{' '}
          {view.trick
            .map(({ seat, card }) => names[seat] + ' played ' + cardLabel(card))
            .join(', ')}
        </p>
      )}
      {view.lastTrick.length > 0 && (
        <p>
          Last trick ·{' '}
          {view.lastTrick
            .map(({ seat, card }) => names[seat] + ' played ' + cardLabel(card))
            .join(', ')}
        </p>
      )}
      <div className="actions" aria-label="Your hand">
        {view.hand.map((card) => (
          <button
            key={card}
            data-card={card}
            disabled={!view.legal.includes(card)}
            onClick={() => play(card)}
          >
            {cardLabel(card)}
          </button>
        ))}
      </div>
    </section>
  )
}
