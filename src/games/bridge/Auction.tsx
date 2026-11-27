import React, { useState } from 'react'
import type {
  AuctionOptions,
  BridgeCall,
  BridgeView,
} from '../../../shared/games/bridge'
import { cardSuits } from '../card-label'

const strains = [...cardSuits, 'no trump']
export const contractLabel = (level: number, strain: number) =>
  level + ' ' + strains[strain]

function callLabel(call: BridgeCall) {
  return call.kind === 'bid'
    ? contractLabel(call.level, call.strain)
    : call.kind
}

function BiddingControls({
  options,
  send,
}: {
  options: AuctionOptions
  send: (call: BridgeCall) => void
}) {
  const [choice, choose] = useState(options.minimum)
  return (
    <div className="actions">
      {options.minimum < 35 && (
        <label>
          Contract bid
          <select
            value={choice}
            onChange={(event) => choose(Number(event.currentTarget.value))}
          >
            {Array.from(
              { length: 35 - options.minimum },
              (_, index) => options.minimum + index,
            ).map((value) => (
              <option key={value} value={value}>
                {contractLabel(Math.floor(value / 5) + 1, value % 5)}
              </option>
            ))}
          </select>
        </label>
      )}
      {options.minimum < 35 && (
        <button
          onClick={() =>
            send({
              kind: 'bid',
              level: Math.floor(choice / 5) + 1,
              strain: choice % 5,
            })
          }
        >
          Bid
        </button>
      )}
      {options.double && (
        <button onClick={() => send({ kind: 'double' })}>Double</button>
      )}
      {options.redouble && (
        <button onClick={() => send({ kind: 'redouble' })}>Redouble</button>
      )}
      <button onClick={() => send({ kind: 'pass' })}>Pass</button>
    </div>
  )
}

export function Auction({
  view,
  names,
  send,
}: {
  view: BridgeView
  names: string[]
  send: (call: BridgeCall) => void
}) {
  return (
    <div>
      <h3>Auction</h3>
      {view.auction.length > 0 && (
        <ol className="bridge-auction">
          {view.auction.map((call, index) => (
            <li key={index}>
              {names[call.seat]} · {callLabel(call)}
            </li>
          ))}
        </ol>
      )}
      {view.bidding && <BiddingControls options={view.bidding} send={send} />}
    </div>
  )
}
