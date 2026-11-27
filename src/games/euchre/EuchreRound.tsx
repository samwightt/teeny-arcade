import React from 'react'
import type { EuchreMove, EuchreView } from '../../../shared/games/euchre'
import { cardLabel, cardSuits, cardText } from '../card-label'
import { TrumpPicker } from './TrumpPicker'

export function EuchreRound({
  view,
  names,
  send,
}: {
  view: EuchreView
  names: string[]
  send: (move: EuchreMove) => void
}) {
  const discarding = view.phase === 'discard'
  const action = discarding ? 'discard' : 'play'
  const teams = [names[0] + ' & ' + names[2], names[1] + ' & ' + names[3]]
  const result = view.result
  const status = result
    ? result.matchWinner === undefined
      ? 'Hand complete.'
      : teams[result.matchWinner] + ' win the match.'
    : discarding
      ? names[view.dealer] + ' must discard.'
      : view.phase === 'play'
        ? names[view.turn] + ' to play.'
        : names[view.turn] + ' to choose trump.'
  return (
    <section>
      <h2>Euchre</h2>
      <p>
        {names[view.dealer]} deals · Turn-up {cardLabel(view.up)}
      </p>
      <p role="status">{status}</p>
      <ul>
        {teams.map((team, index) => (
          <li key={index}>
            {team} · {view.points[index]} points · {view.taken[index]} tricks
          </li>
        ))}
      </ul>
      {result && (
        <p>
          {teams[result.team]} earned {result.points} points this hand.
        </p>
      )}
      {view.trump !== undefined && (
        <p>
          Trump {cardSuits[view.trump]} · {names[view.maker!]} called
          {view.alone !== undefined && ' alone'}
        </p>
      )}
      {view.trick.length > 0 && (
        <p>
          Current trick ·{' '}
          {view.trick
            .map((play) => names[play.seat] + ' played ' + cardLabel(play.card))
            .join(', ')}
        </p>
      )}
      {view.lastTrick.length > 0 && (
        <p>
          Last trick ·{' '}
          {view.lastTrick
            .map((play) => names[play.seat] + ' played ' + cardLabel(play.card))
            .join(', ')}
        </p>
      )}
      {view.suits.length > 0 && <TrumpPicker view={view} send={send} />}
      <h3>Your hand</h3>
      <div className="actions">
        {view.hand.map((card) => (
          <button
            key={card}
            data-euchre-card={card}
            disabled={!view.legal.includes(card)}
            aria-label={(discarding ? 'Discard ' : '') + cardLabel(card)}
            onClick={() => send({ kind: action, card })}
          >
            {cardText(card)}
          </button>
        ))}
      </div>
    </section>
  )
}
