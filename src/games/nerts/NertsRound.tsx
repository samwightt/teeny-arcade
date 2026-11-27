import React, { useState } from 'react'
import type { NertsMove, NertsView } from '../../../shared/games/nerts'
import { cardLabel } from '../card-label'

type Props = {
  view: NertsView
  names: string[]
  send: (move: NertsMove) => void
}

function cardText(card: number) {
  const face = card % 13
  return (
    (face < 9 ? face + 2 : ['J', 'Q', 'K', 'A'][face - 9]) +
    ['♣', '♦', '♥', '♠'][Math.floor((card % 52) / 13)]
  )
}

export function NertsRound({ view, names, send }: Props) {
  const [selected, select] = useState<number>()
  const { result } = view
  const winners = result?.winners.map((seat) => names[seat]) ?? []
  const targets =
    view.options.find((option) => option.card === selected)?.targets ?? []
  function play(destination: string) {
    if (selected === undefined) return
    send({ kind: 'play', card: selected, destination })
    select(undefined)
  }

  function source(card: number, pile: string) {
    return (
      <button
        key={card}
        data-source={card}
        aria-label={'Select ' + cardLabel(card % 52) + ' from ' + pile}
        aria-pressed={selected === card}
        disabled={!view.options.some((option) => option.card === card)}
        onClick={() => select(selected === card ? undefined : card)}
      >
        {cardText(card)}
      </button>
    )
  }

  return (
    <section>
      <h2>Nerts</h2>
      {result && (
        <p role="status">
          {winners.length
            ? winners.join(' and ') +
              (winners.length === 1
                ? ' wins the match.'
                : ' tie for the match.')
            : result.caller === null
              ? 'Blocked hand scored.'
              : names[result.caller] + ' called Nerts!'}
        </p>
      )}
      <ul>
        {names.map((name, seat) => {
          const delta = result?.scores[seat]
          const { remaining, total } = view.players[seat]
          return (
            <li key={seat}>
              {name} ·{' '}
              {delta === undefined
                ? remaining + ' left'
                : (delta > 0 ? '+' : '') + delta + ' this hand'}{' '}
              · {total} total
            </li>
          )
        })}
      </ul>
      {!result && view.nertsTop === undefined && (
        <button onClick={() => send({ kind: 'call' })}>Call Nerts!</button>
      )}
      <h3>Shared foundations</h3>
      <div className="nerts-row">
        <button
          data-target="new-foundation"
          disabled={!targets.includes('new-foundation')}
          onClick={() => play('new-foundation')}
        >
          Start foundation
        </button>
        {view.foundations.map(({ top, count }, index) => (
          <button
            key={index}
            data-target={'foundation-' + index}
            aria-label={`Foundation ${index + 1}, ${cardLabel(top % 52)}`}
            disabled={!targets.includes('foundation-' + index)}
            onClick={() => play('foundation-' + index)}
          >
            {cardText(top)}
            {count === 13 && ' complete'}
          </button>
        ))}
      </div>
      <h3>Your layout</h3>
      <div className="nerts-row">
        <div>
          Nerts pile{' '}
          {view.nertsTop !== undefined && source(view.nertsTop, 'Nerts pile')}
        </div>
        <div>
          Waste {view.wasteTop !== undefined && source(view.wasteTop, 'waste')}
        </div>
        <button
          disabled={
            Boolean(view.result) ||
            (!view.stockCount && view.wasteTop === undefined)
          }
          onClick={() => {
            select(undefined)
            send({ kind: 'stock' })
          }}
        >
          {view.stockCount
            ? 'Turn stock (' + view.stockCount + ')'
            : 'Recycle waste'}
        </button>
      </div>
      <div className="nerts-work">
        {view.work.map((pile, index) => (
          <div key={index}>
            <button
              data-target={'work-' + index}
              disabled={!targets.includes('work-' + index)}
              onClick={() => play('work-' + index)}
            >
              Work {index + 1}
            </button>
            {pile.map((card) => source(card, 'work ' + (index + 1)))}
          </div>
        ))}
      </div>
      {!result && (
        <div className="actions nerts-votes">
          <button onClick={() => send({ kind: 'vote', vote: 'rotate' })}>
            Rotate stock (
            {view.votes.filter((vote) => vote === 'rotate').length}/4)
          </button>
          <button onClick={() => send({ kind: 'vote', vote: 'end' })}>
            Score blocked hand (
            {view.votes.filter((vote) => vote === 'end').length}/4)
          </button>
        </div>
      )}
    </section>
  )
}
