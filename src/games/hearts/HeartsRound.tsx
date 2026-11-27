import React, { useState } from 'react'
import type { HeartsView } from '../../../shared/room-protocol'

import { cardLabel } from '../card-label'

type Props = {
  view: HeartsView
  names: string[]
  seat: number
  turn: number
  finished: boolean
  pass: (cards: number[]) => void
  play: (card: number) => void
}

export function HeartsRound({
  view,
  names,
  seat,
  turn,
  finished,
  pass,
  play,
}: Props) {
  const [selected, setSelected] = useState<number[]>([])
  const canPass = view.passing && !view.passed[seat]
  const winners = names.filter(
    (_, i) => view.scores[i] === Math.min(...view.scores),
  )
  const status = finished
    ? winners.join(' and ') +
      (winners.length === 1 ? ' wins.' : ' tie for first.')
    : view.passing
      ? canPass
        ? 'Choose three cards to pass left.'
        : 'Waiting for all players to pass.'
      : turn === seat
        ? 'Your turn.'
        : names[turn] + '’s turn.'

  return (
    <section>
      <h2>Hearts</h2>
      <p role="status">{status}</p>
      <ul aria-label="Scores">
        {names.map((name, i) => (
          <li key={i}>
            {name} · {view.scores[i]} points
          </li>
        ))}
      </ul>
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
        {view.hand.map((card) => {
          const picked = selected.includes(card)
          return (
            <button
              key={card}
              data-card={card}
              aria-pressed={canPass ? picked : undefined}
              disabled={
                canPass
                  ? !picked && selected.length >= 3
                  : !view.legal.includes(card)
              }
              onClick={() => {
                if (!canPass) play(card)
                else
                  setSelected(
                    picked
                      ? selected.filter((value) => value !== card)
                      : [...selected, card],
                  )
              }}
            >
              {cardLabel(card)}
            </button>
          )
        })}
      </div>
      {canPass && (
        <button disabled={selected.length !== 3} onClick={() => pass(selected)}>
          Pass cards left
        </button>
      )}
    </section>
  )
}
