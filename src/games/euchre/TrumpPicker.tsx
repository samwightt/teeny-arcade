import React, { useState } from 'react'
import type { EuchreMove, EuchreView } from '../../../shared/games/euchre'
import { cardSuits } from '../card-label'

export function TrumpPicker({
  view,
  send,
}: {
  view: EuchreView
  send: (move: EuchreMove) => void
}) {
  const [alone, setAlone] = useState(false)
  return (
    <div className="actions">
      <label className="euchre-alone">
        <input
          type="checkbox"
          checked={alone}
          onChange={(event) => setAlone(event.currentTarget.checked)}
        />
        Go alone
      </label>
      {view.suits.map((suit) => (
        <button
          key={suit}
          data-trump={suit}
          onClick={() => send({ kind: 'trump', suit, alone })}
        >
          {view.phase === 'offer' ? 'Order up ' : 'Name '}
          {cardSuits[suit]}
        </button>
      ))}
      {view.canPass && (
        <button onClick={() => send({ kind: 'pass' })}>Pass</button>
      )}
    </div>
  )
}
