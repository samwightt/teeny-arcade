import React from 'react'
import {
  spyPalette,
  type SpyAction,
  type SpyTeam,
  type SpyView,
  type TeamColor,
} from '../../../shared/games/spymaster'
import { ClueForm } from './ClueForm'

const teamNames: Record<SpyTeam, string> = { yellow: 'Team 1', green: 'Team 2' }

type Props = {
  view: SpyView
  names: string[]
  send: (action: SpyAction) => void
}

export function SpyRound({ view, names, send }: Props) {
  const { clue, cards, colors, result } = view
  const turn = teamNames[view.team]
  const status = result
    ? teamNames[result.winner] +
      ' wins.' +
      (result.reason === 'kill' ? ' ' + turn + ' revealed the kill card.' : '')
    : turn +
      ' · ' +
      (clue
        ? clue.word +
          ' · ' +
          clue.number +
          ' · ' +
          clue.remaining +
          ' guesses left'
        : 'Waiting for a clue')
  return (
    <section>
      <h2>Spymaster</h2>
      <p>
        You are the {view.lead ? 'lead' : 'guesser'} for{' '}
        {teamNames[view.ownTeam]}.
      </p>
      <ul>
        <li>
          Team 1 ({colors.yellow}) · {names[0]} and {names[2]}
        </li>
        <li>
          Team 2 ({colors.green}) · {names[1]} and {names[3]}
        </li>
      </ul>
      {view.canColor && (
        <div className="actions">
          {(['yellow', 'green'] as const).map((team) => (
            <label key={team}>
              {teamNames[team]} color
              <select
                value={colors[team]}
                onChange={(event) =>
                  send({
                    type: 'spy-color',
                    team,
                    color: event.currentTarget.value as TeamColor,
                  })
                }
              >
                {(Object.keys(spyPalette) as TeamColor[]).map((color) => (
                  <option
                    key={color}
                    value={color}
                    disabled={
                      color === colors[team === 'yellow' ? 'green' : 'yellow']
                    }
                  >
                    {color}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
      <p role="status">{status}</p>
      {view.canClue && <ClueForm send={send} />}
      <div className="spy-grid">
        {cards.map((card, index) => {
          const kind = card.kind
          const team = kind === 'yellow' || kind === 'green' ? kind : undefined
          const label = team
            ? teamNames[team]
            : kind === 'kill'
              ? 'Kill card'
              : kind === 'neutral'
                ? 'Neutral'
                : null
          return (
            <button
              key={card.word}
              type="button"
              data-word={index}
              data-kind={kind}
              data-revealed={card.revealed}
              disabled={!view.canGuess || card.revealed}
              style={
                team ? { backgroundColor: spyPalette[colors[team]] } : undefined
              }
              onClick={() => send({ type: 'spy-guess', index })}
            >
              <span>{card.word}</span>
              {label && (
                <small>
                  {label}
                  {card.revealed && ' · Revealed'}
                </small>
              )}
            </button>
          )
        })}
      </div>
      {view.canEnd && (
        <button onClick={() => send({ type: 'spy-end' })}>End turn</button>
      )}
    </section>
  )
}
