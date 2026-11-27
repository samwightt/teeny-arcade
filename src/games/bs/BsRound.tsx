import React, { useState } from 'react'
import type { BsAction, BsView } from '../../../shared/games/bs'
import { cardLabel, cardText } from '../card-label'

const ranks = [
  'aces',
  'twos',
  'threes',
  'fours',
  'fives',
  'sixes',
  'sevens',
  'eights',
  'nines',
  'tens',
  'jacks',
  'queens',
  'kings',
]

export function BsRound({
  view,
  names,
  send,
}: {
  view: BsView
  names: string[]
  send: (action: BsAction) => void
}) {
  const [selected, select] = useState<number[]>([])
  const rank = ranks[view.rank - 1]
  const { play, winner, reveal } = view

  return (
    <section>
      <h2>BS</h2>
      <p role="status">
        {winner !== undefined
          ? names[winner] + ' wins.'
          : play
            ? names[play.seat] + ' declared ' + play.count + ' ' + rank + '.'
            : (view.canDeclare
                ? 'Your turn. Declare '
                : names[view.turn] + ' must declare ') +
              rank +
              '.'}
      </p>
      <p>{view.pileCount} cards face down</p>
      <ul>
        {names.map((name, seat) => (
          <li key={seat}>
            {name} · {view.counts[seat]} cards
          </li>
        ))}
      </ul>
      {reveal && (
        <div>
          <p>
            {reveal.truthful
              ? names[reveal.declarer] +
                ' told the truth. ' +
                names[reveal.pickup] +
                ' picks up the pile.'
              : names[reveal.declarer] + ' bluffed and picks up the pile.'}
          </p>
          <p>{reveal.cards.map(cardLabel).join(', ')}</p>
        </div>
      )}
      {play && view.canRespond && (
        <div className="actions">
          <button
            onClick={() =>
              send({ type: 'bs-respond', id: play.id, choice: 'challenge' })
            }
          >
            Challenge
          </button>
          <button
            onClick={() =>
              send({ type: 'bs-respond', id: play.id, choice: 'pass' })
            }
          >
            Pass
          </button>
        </div>
      )}
      <h3>Your hand</h3>
      <div className="actions bs-hand">
        {view.hand.map((card) => {
          const picked = selected.includes(card)
          return (
            <button
              key={card}
              data-bs-card={card}
              aria-label={cardLabel(card)}
              aria-pressed={picked}
              disabled={!view.canDeclare || (!picked && selected.length >= 4)}
              onClick={() =>
                select(
                  picked
                    ? selected.filter((value) => value !== card)
                    : [...selected, card],
                )
              }
            >
              {cardText(card)}
            </button>
          )
        })}
      </div>
      {view.canDeclare && (
        <button
          disabled={!selected.length}
          onClick={() => {
            send({ type: 'bs-declare', cards: selected })
            select([])
          }}
        >
          Declare {rank}
        </button>
      )}
    </section>
  )
}
