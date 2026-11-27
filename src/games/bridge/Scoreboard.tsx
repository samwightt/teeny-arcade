import React from 'react'
import type { BridgeView } from '../../../shared/games/bridge'

export function Scoreboard({
  view,
  teams,
}: {
  view: BridgeView
  teams: string[]
}) {
  const { ledger, result, taken } = view
  return (
    <div>
      <ul>
        {teams.map((team, index) => (
          <li key={index}>
            {team} · {taken[index]} tricks · {ledger.below[index]} below the
            line · {ledger.games[index]}{' '}
            {ledger.games[index] === 1 ? 'game' : 'games'} ·{' '}
            {ledger.totals[index]} total
            {ledger.games[index] > 0 && ' · Vulnerable'}
          </li>
        ))}
      </ul>
      {result?.kind === 'played' && (
        <>
          <p>
            {teams[result.team]} · {result.below} below the line ·{' '}
            {result.above} above the line
          </p>
          {result.gameWon !== undefined && (
            <p>
              {teams[result.gameWon]} won the game.
              {result.rubberBonus > 0 &&
                ' Rubber bonus ' + result.rubberBonus + '.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}
