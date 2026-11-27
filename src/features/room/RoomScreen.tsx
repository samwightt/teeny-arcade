import React, { useState } from 'react'
import { FourRound } from '../../games/four/FourRound'
import { HeartsRound } from '../../games/hearts/HeartsRound'
import { SpadesRound } from '../../games/spades/SpadesRound'
import { PipRound } from '../../games/pip-rally/PipRound'
import { MahjongRound } from '../../games/mahjong/MahjongRound'
import { HoldemRound } from '../../games/holdem/HoldemRound'
import { NertsRound } from '../../games/nerts/NertsRound'
import { BsRound } from '../../games/bs/BsRound'
import { SpyRound } from '../../games/spymaster/SpyRound'
import { EuchreRound } from '../../games/euchre/EuchreRound'
import { BridgeRound } from '../../games/bridge/BridgeRound'
import { GoFishRound } from '../../games/go-fish/GoFishRound'
import { Lobby } from './Lobby'
import { RoomEntry } from './RoomEntry'
import { useRoomSocket } from './useRoomSocket'

export function RoomScreen({ id }: { id: string }) {
  const { view, connected, error, reportError, joining, rejoin, send } =
    useRoomSocket(id)
  const [copied, setCopied] = useState(false)

  if (view && !connected) return <p role="status">Reconnecting…</p>
  if (error && !view) return <p role="alert">{error}</p>
  if (joining) return <RoomEntry id={id} onJoin={rejoin} />
  return (
    <section>
      <header>
        <h1>Game room</h1>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                location.origin + '/room/' + id,
              )
              setCopied(true)
            } catch {
              reportError('Copy the room address from your browser.')
            }
          }}
        >
          {copied ? 'Link copied' : 'Copy invite link'}
        </button>
      </header>
      {view?.names.map((name, i) => (
        <p key={i}>
          {name}
          {i === 0 ? ' · Host' : ''}
        </p>
      ))}
      {view?.bridge && (
        <BridgeRound
          view={view.bridge}
          names={view.names}
          send={(move) => send({ type: 'bridge-act', move })}
        />
      )}
      {view?.euchre && (
        <EuchreRound
          view={view.euchre}
          names={view.names}
          send={(move) => send({ type: 'euchre-act', move })}
        />
      )}
      {view?.spy && <SpyRound view={view.spy} names={view.names} send={send} />}
      {view?.bs && <BsRound view={view.bs} names={view.names} send={send} />}
      {view?.nerts && (
        <NertsRound
          key={view.nerts.round}
          view={view.nerts}
          names={view.names}
          send={(move) =>
            send({
              type: 'nerts-act',
              round: view.nerts!.round,
              sequence: view.nerts!.sequence,
              move,
            })
          }
        />
      )}
      {view?.holdem && (
        <HoldemRound
          view={view.holdem}
          names={view.names}
          send={(move) => send({ type: 'holdem-act', move })}
        />
      )}
      {view?.mahjong && (
        <MahjongRound
          view={view.mahjong}
          names={view.names}
          seat={view.seat}
          send={send}
        />
      )}
      {view?.pip && (
        <PipRound
          key={view.phase + view.turn}
          view={view.pip}
          names={view.names}
          seat={view.seat}
          turn={view.turn}
          finished={view.phase === 'finished'}
          roll={(hold) => send({ type: 'roll', hold })}
          score={(category) => send({ type: 'score', category })}
        />
      )}
      {view?.spades && (
        <SpadesRound
          key={view.spades.bids.includes(null) ? 'bid' : 'play'}
          view={view.spades}
          names={view.names}
          seat={view.seat}
          turn={view.turn}
          bid={(value) => send({ type: 'bid', value })}
          play={(card) => send({ type: 'play', card })}
        />
      )}
      {view?.hearts && (
        <HeartsRound
          key={view.hearts.passing ? 'pass' : 'play'}
          view={view.hearts}
          names={view.names}
          seat={view.seat}
          turn={view.turn}
          finished={view.phase === 'finished'}
          pass={(cards) => send({ type: 'pass', cards })}
          play={(card) => send({ type: 'play', card })}
        />
      )}
      {view?.four && (
        <FourRound
          {...view.four}
          turn={view.turn}
          seat={view.seat}
          names={view.names}
          drop={(column) => send({ type: 'drop', column })}
        />
      )}
      {view?.gameId === 'fish' && view.phase !== 'lobby' && (
        <GoFishRound
          view={view}
          ask={(target, rank) => send({ type: 'ask', target, rank })}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {view && view.phase !== 'playing' && (
        <Lobby
          host={view.seat === 0}
          gameId={view.gameId}
          count={view.names.length}
          send={send}
        />
      )}
    </section>
  )
}
