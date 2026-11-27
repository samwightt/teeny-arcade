import React from 'react'
import type { GameId, RoomAction } from '../../../shared/room-protocol'
type Props = {
  host: boolean
  count: number
  gameId: GameId | null
  send: (action: RoomAction) => void
}
export function Lobby({ host, count, gameId, send }: Props) {
  if (!host) return <p>Waiting for the host to deal.</p>
  return (
    <div className="actions">
      <label>
        Game
        <select
          aria-label="Game"
          value={gameId ?? ''}
          onChange={(e) => {
            if (e.currentTarget.value === 'fish')
              send({ type: 'select', gameId: e.currentTarget.value })
          }}
        >
          <option value="" disabled>
            Choose a game
          </option>
          <option value="fish">Go Fish</option>
        </select>
      </label>
      <button
        disabled={!gameId || count < 2}
        onClick={() => send({ type: 'start' })}
      >
        Start round
      </button>
    </div>
  )
}
