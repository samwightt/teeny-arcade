import React from 'react'
import type { BridgeMove, BridgeView } from '../../../shared/games/bridge'
import { Auction, contractLabel } from './Auction'
import { Scoreboard } from './Scoreboard'
import { BridgeCards } from './BridgeCards'
import { cardLabel } from '../card-label'

export function BridgeRound({
  view,
  names,
  send,
}: {
  view: BridgeView
  names: string[]
  send: (move: BridgeMove) => void
}) {
  const { contract, dummy, result } = view
  const teams = [names[0] + ' & ' + names[2], names[1] + ' & ' + names[3]]
  const turn = names[view.turn]
  let status = !contract ? turn + ' to call.' : turn + '’s hand to play.'
  if (view.controller !== undefined && view.controller !== view.turn)
    status =
      turn + '’s hand to play · ' + names[view.controller] + ' controls dummy.'
  if (result?.kind === 'passed') status = 'Passed out. No contract.'
  if (result?.kind === 'played') {
    if (result.winners.length)
      status =
        result.winners.map((team) => teams[team]).join(' and ') +
        (result.winners.length === 1 ? ' win the rubber.' : ' tie the rubber.')
    else
      status =
        result.difference < 0
          ? 'Contract down ' + -result.difference + '.'
          : result.difference > 0
            ? 'Contract made with ' + result.difference + ' over.'
            : 'Contract made.'
  }
  const play = (card: number) => send({ kind: 'play', card })
  return (
    <section>
      <h2>Contract Bridge</h2>
      <p>{names[view.dealer]} deals</p>
      <p role="status">{status}</p>
      <Scoreboard view={view} teams={teams} />
      {contract && (
        <p>
          {contractLabel(contract.level, contract.strain)}
          {contract.multiplier === 2
            ? ' doubled'
            : contract.multiplier === 4
              ? ' redoubled'
              : ''}
          {' · ' + names[contract.declarer] + ' declares'}
        </p>
      )}
      {view.trick.length > 0 && (
        <p>
          Current trick ·{' '}
          {view.trick
            .map((item) => names[item.seat] + ' played ' + cardLabel(item.card))
            .join(', ')}
        </p>
      )}
      {view.lastTrick.length > 0 && (
        <p>
          Last trick ·{' '}
          {view.lastTrick
            .map((item) => names[item.seat] + ' played ' + cardLabel(item.card))
            .join(', ')}
        </p>
      )}
      <Auction
        view={view}
        names={names}
        send={(call) => send({ kind: 'call', call })}
      />
      {dummy && (
        <BridgeCards
          label={names[dummy.seat] + '’s dummy hand'}
          cards={dummy.hand}
          legal={view.turn === dummy.seat ? view.legal : []}
          play={play}
        />
      )}
      {dummy?.seat !== view.seat && (
        <BridgeCards
          label="Your hand"
          cards={view.hand}
          legal={view.turn === view.seat ? view.legal : []}
          play={play}
        />
      )}
    </section>
  )
}
