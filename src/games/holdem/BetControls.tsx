import React, { useState } from 'react'
import type { HoldemMove, HoldemView } from '../../../shared/games/holdem'

type Props = {
  actions: NonNullable<HoldemView['actions']>
  send: (move: HoldemMove) => void
}

export function BetControls({ actions, send }: Props) {
  const { raise } = actions
  const [amount, setAmount] = useState(String(raise?.min ?? ''))
  return (
    <div className="actions">
      <button onClick={() => send({ kind: 'fold' })}>Fold</button>
      <button onClick={() => send({ kind: 'call' })}>
        {actions.call ? 'Call ' + actions.call : 'Check'}
      </button>
      {raise && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            send({ kind: 'raise', to: Number(amount) })
          }}
        >
          <label>
            Total bet this street
            <input
              type="number"
              required
              min={raise.min}
              max={raise.max}
              value={amount}
              onChange={(event) => setAmount(event.currentTarget.value)}
            />
          </label>
          <button type="submit">{actions.opening ? 'Bet' : 'Raise'}</button>
        </form>
      )}
    </div>
  )
}
