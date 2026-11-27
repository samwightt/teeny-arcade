import React, { useState } from 'react'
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
