import React from 'react'
import type { HoldemMove, HoldemView } from '../../../shared/games/holdem'
import { cardLabel } from '../card-label'
import { BetControls } from './BetControls'

type Props = {
  view: HoldemView
  names: string[]
  send: (move: HoldemMove) => void
}

function Cards({ cards, label }: { cards: number[]; label: string }) {
  return (
    <div className="cards" role="group" aria-label={label}>
      {cards.map((card) => (
        <span key={card}>
          <small>{cardLabel(card)}</small>
        </span>
      ))}
    </div>
  )
}

export function HoldemRound({ view, names, send }: Props) {
  const result = view.result
  const street =
    view.board.length === 5
      ? 'River'
      : view.board.length === 4
        ? 'Turn'
        : view.board.length === 3
          ? 'Flop'
          : 'Preflop'
  return (
    <section>
      <h2>Texas Hold’em</h2>
      {!result && (
        <p role="status">
          {street} ·{' '}
          {view.actions ? 'Your turn.' : names[view.turn] + '’s turn.'}
        </p>
      )}
      <p>Pot {view.pot} · Blinds 1 / 2 play chips</p>
      <Cards cards={view.board} label="Community cards" />
      <ul>
        {view.players.map((player, seat) => (
          <li key={seat}>
            {names[seat]}
            {view.button === seat ? ' · Dealer' : ''} · {player.stack} chips
            {player.street > 0 && ' · Bet ' + player.street}
            {!player.seated
              ? ' · Sitting out'
              : player.folded
                ? ' · Folded'
                : player.stack === 0
                  ? ' · All in'
                  : ''}
          </li>
        ))}
      </ul>
      <Cards cards={view.hole} label="Your hole cards" />
      {view.actions && <BetControls actions={view.actions} send={send} />}
      {result && (
        <div>
          <h3>{result.kind === 'showdown' ? 'Showdown' : 'Hand complete'}</h3>
          <ul>
            {result.pots.map(({ chips, winners }, i) => (
              <li key={i}>
                {i ? 'Side pot ' + i : 'Main pot'} · {chips} chips ·{' '}
                {winners.map((seat) => names[seat]).join(' and ')}
              </li>
            ))}
            {result.refunds.map(({ seat, chips }) => (
              <li key={seat}>
                {names[seat]} gets {chips} uncalled chips back.
              </li>
            ))}
          </ul>
          {result.revealed.map(
            (cards, seat) =>
              cards && (
                <div key={seat}>
                  <p>
                    {names[seat]} · {result.ranks[seat]}
                  </p>
                  <Cards
                    cards={cards}
                    label={names[seat] + '’s revealed cards'}
                  />
                </div>
              ),
          )}
        </div>
      )}
    </section>
  )
}
