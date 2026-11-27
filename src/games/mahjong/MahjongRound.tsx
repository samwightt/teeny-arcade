import React from 'react'
import {
  winds,
  type MahjongAction,
  type MahjongView,
} from '../../../shared/games/mahjong'
import { Table } from './Table'
import { Tile, tileLabel } from './Tile'

type Props = {
  view: MahjongView
  names: string[]
  seat: number
  send: (action: MahjongAction) => void
}

export function MahjongRound({ view, names, seat, send }: Props) {
  const offer = view.offer
  const result = view.result
  const status =
    result?.kind === 'draw'
      ? 'Wall exhausted. Draw.'
      : result?.kind === 'win'
        ? names[result.winner] +
          (result.method === 'draw'
            ? ' wins by self-draw'
            : result.method === 'rob'
              ? ' wins by robbing ' + names[result.from!] + '’s kong'
              : ' wins on ' + names[result.from!] + '’s discard') +
          ' · ' +
          result.score.fan +
          ' fan'
        : offer
          ? view.claims.length
            ? 'Claim the tile or pass.'
            : 'Waiting for claims.'
          : view.turn === seat
            ? 'Your turn.'
            : names[view.turn] + '’s turn.'
  return (
    <section>
      <h2>Hong Kong Mahjong</h2>
      <p role="status">{status}</p>
      <p>
        {winds[view.roundWind]} round · {view.remaining} tiles in the wall
      </p>
      {result?.kind === 'win' && (
        <div
          role="region"
          aria-label={names[result.winner] + '’s winning tiles'}
        >
          <h3>Winning tiles</h3>
          <div className="mahjong-rack">
            {result.hand.map((tile, i) => (
              <Tile key={i} tile={tile} />
            ))}
          </div>
          {result.score.patterns.length > 0 && (
            <ul>
              {result.score.patterns.map(({ label, fan }) => (
                <li key={label}>
                  {label} · {fan} fan
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {offer && (
        <div>
          <p>
            {names[offer.from]} {offer.kong ? 'declared a kong' : 'discarded'}
          </p>
          <Tile tile={offer.tile} />
          {view.claims.length > 0 && (
            <div className="actions">
              {view.claims.map(({ id, tiles }) => {
                const label =
                  id === 'win'
                    ? 'Claim win'
                    : id === 'pung'
                      ? 'Pung'
                      : id === 'kong'
                        ? 'Kong'
                        : 'Chow'
                return (
                  <button
                    key={id}
                    data-claim={id}
                    onClick={() =>
                      send({
                        type: 'mahjong-claim',
                        offer: offer.id,
                        choice: id,
                      })
                    }
                  >
                    {label}
                    {tiles.length > 0 && ' ' + tiles.map(tileLabel).join(', ')}
                  </button>
                )
              })}
              <button
                onClick={() =>
                  send({
                    type: 'mahjong-claim',
                    offer: offer.id,
                    choice: 'pass',
                  })
                }
              >
                Pass
              </button>
            </div>
          )}
        </div>
      )}
      {(view.canWin || view.kongs.length > 0) && (
        <div className="actions">
          {view.canWin && (
            <button onClick={() => send({ type: 'mahjong-win' })}>
              Declare win
            </button>
          )}
          {view.kongs.map((tile) => (
            <button
              key={tile}
              onClick={() => send({ type: 'mahjong-kong', tile })}
            >
              Declare kong of {tileLabel(tile)}
            </button>
          ))}
        </div>
      )}
      <h3>Your tiles</h3>
      <div className="mahjong-rack">
        {view.hand.map((tile, index) => (
          <button
            key={index}
            className="mahjong-tile-button"
            disabled={!view.discardable.includes(tile)}
            data-tile={tile}
            aria-label={'Discard ' + tileLabel(tile)}
            onClick={() => send({ type: 'mahjong-discard', tile })}
          >
            <Tile tile={tile} />
          </button>
        ))}
      </div>
      <Table view={view} names={names} />
    </section>
  )
}
