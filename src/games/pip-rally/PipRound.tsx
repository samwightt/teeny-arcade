import React, { useState } from 'react'
import type { Category, PipView } from '../../../shared/games/pip-rally'
import { Scorecard } from './Scorecard'

const faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']

type Props = {
  view: PipView
  names: string[]
  seat: number
  turn: number
  finished: boolean
  roll: (hold: number[]) => void
  score: (category: Category) => void
}

export function PipRound({
  view,
  names,
  seat,
  turn,
  finished,
  roll,
  score,
}: Props) {
  const [held, setHeld] = useState<number[]>([])
  const active = !finished && turn === seat
  const canReroll = active && view.rolls < 3

  const highScore = Math.max(...view.cards.map((card) => card.total))
  const winners = names.filter((_, i) => view.cards[i]?.total === highScore)
  const result =
    winners.join(' and ') +
    (winners.length === 1 ? ' wins with ' : ' tie with ') +
    highScore +
    ' points.'

  return (
    <section>
      <h2>Pip Rally</h2>
      <p role="status">
        {finished
          ? result
          : (active ? 'Your turn.' : names[turn] + '’s turn.') +
            ' ' +
            view.rolls +
            ' of 3 rolls used.'}
      </p>
      <div className="pip-dice" aria-label="Current dice">
        {view.dice.map((face, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Die ${index + 1}, showing ${face}`}
            aria-pressed={held.includes(index)}
            disabled={!canReroll}
            onClick={() =>
              setHeld((current) =>
                current.includes(index)
                  ? current.filter((die) => die !== index)
                  : [...current, index],
              )
            }
          >
            <span aria-hidden="true">{faces[face - 1]}</span>
          </button>
        ))}
      </div>
      {!finished && (
        <button
          disabled={!canReroll || held.length === 5}
          onClick={() => roll(held)}
        >
          {view.rolls ? 'Roll unheld dice' : 'Roll dice'}
        </button>
      )}
      <Scorecard
        view={view}
        names={names}
        seat={seat}
        canScore={active && view.rolls > 0}
        score={score}
      />
    </section>
  )
}
