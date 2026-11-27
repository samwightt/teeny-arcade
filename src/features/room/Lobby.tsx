import React from 'react'
import {
  canStart,
  gameOptions,
  isGameId,
  type GameId,
  type RoomAction,
} from '../../../shared/room-protocol'
type Props = {
  host: boolean
  count: number
  gameId: GameId | null
  send: (action: RoomAction) => void
}
export function Lobby({ host, count, gameId, send }: Props) {
  const option = gameId && gameOptions[gameId]
  const required = option && option.min === option.max ? option.min : null
  const seats = required && (
    <p>
      {count} of {required} seats filled
    </p>
  )
  if (!host)
    return (
      <>
        {seats}
        <p>Waiting for the host to start.</p>
      </>
    )
  return (
    <div className="actions">
      {seats}
      <label>
        Game
        <select
          aria-label="Game"
          value={gameId ?? ''}
          onChange={(e) => {
            const value = e.currentTarget.value
            if (isGameId(value)) send({ type: 'select', gameId: value })
          }}
        >
          <option value="" disabled>
            Choose a game
          </option>
          {Object.entries(gameOptions).map(([id, option]) => (
            <option key={id} value={id} disabled={count > option.max}>
              {option.label} ·{' '}
              {option.min === option.max
                ? option.min
                : option.min + '–' + option.max}{' '}
              players
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={!gameId || !canStart(gameId, count)}
        onClick={() => send({ type: 'start' })}
      >
        Start round
      </button>
    </div>
  )
}
