import React from 'react'
import { winds, type MahjongView } from '../../../shared/games/mahjong'
import { Tile } from './Tile'

export function Table({ view, names }: { view: MahjongView; names: string[] }) {
  const result = view.result
  return (
    <div className="mahjong-table">
      {names.map((name, seat) => {
        const wind = winds[(seat - view.dealer + 4) % 4]
        const delta = result?.kind === 'win' ? result.payments[seat] : 0
        return (
          <div key={seat}>
            <h3>
              {name} · {wind} · {view.totals[seat]} points
            </h3>
            <p>
              {view.counts[seat]} concealed
              {delta !== 0 && ' · Hand ' + (delta > 0 ? '+' : '') + delta}
            </p>
            {view.melds[seat].length > 0 && (
              <div
                className="mahjong-melds"
                role="group"
                aria-label={name + '’s sets'}
              >
                {view.melds[seat].map((meld, i) => (
                  <div
                    key={i}
                    className="mahjong-rack"
                    role="group"
                    aria-label={meld.kind}
                  >
                    {meld.tiles.map((tile, index) => (
                      <Tile key={index} tile={tile} />
                    ))}
                  </div>
                ))}
              </div>
            )}
            {view.discards[seat].length > 0 && (
              <div
                className="mahjong-rack"
                role="group"
                aria-label={name + '’s discards'}
              >
                {view.discards[seat].map((tile, index) => (
                  <Tile key={index} tile={tile} />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
