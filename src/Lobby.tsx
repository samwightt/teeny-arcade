import React from 'react'
type Props = {
  host: boolean
  count: number
  selected: boolean
  send: (type: string) => void
}
export function Lobby({ host, count, selected, send }: Props) {
  if (!host) return <p>Waiting for the host to deal.</p>
  return (
    <div className="actions">
      <label>
        Game
        <select
          aria-label="Game"
          value={selected ? 'fish' : ''}
          onChange={() => send('select')}
        >
          <option value="" disabled>
            Choose a game
          </option>
          <option value="fish">Go Fish</option>
        </select>
      </label>
      <button disabled={!selected || count < 2} onClick={() => send('start')}>
        Start round
      </button>
    </div>
  )
}
