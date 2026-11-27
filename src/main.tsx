import './style.css'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  useNavigate,
  Link,
} from '@tanstack/react-router'
import { Round, face } from './Round'
import { Lobby } from './Lobby'
import PartySocket from 'partysocket'
import { useStore } from 'zustand'
import { createRoomStore } from './room-store'
function Entry({ id, onJoin }: { id?: string; onJoin?: () => void } = {}) {
  const [name, setName] = useState(''),
    [error, setError] = useState('')
  const nav = useNavigate()
  return (
    <section className="entry">
      <h1>{id ? 'Pull up a chair.' : 'Game night, anyone?'}</h1>
      <p>
        {id
          ? 'Choose a name to join this table.'
          : 'Create a room and invite your friends to play Go Fish.'}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            const res = await fetch('/api/rooms' + (id ? '/' + id : ''), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name }),
            })
            const data = (await res.json()) as { id: string; error?: string }
            if (!res.ok) throw Error(data.error)
            if (onJoin) onJoin()
            else await nav({ to: '/room/$id', params: { id: data.id } })
          } catch (e) {
            setError((e as Error).message)
          }
        }}
      >
        <label>
          Your name
          <input
            required
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <button>{id ? 'Join room' : 'Create room'}</button>
      </form>
      <p role="alert">{error}</p>
    </section>
  )
}
function RoomScreen({ id }: { id: string }) {
  const [roomStore] = useState(createRoomStore)
  const { view, connected, error, receive, disconnect, reportError } =
    useStore(roomStore)
  const [joining, setJoining] = useState(false)
  const [version, reconnect] = useState(0)
  const [copied, setCopied] = useState(false)
  const channel = useRef<PartySocket | null>(null)
  useEffect(() => {
    const socket = new PartySocket({
      host: location.host,
      room: id,
      party: 'room',
    })
    channel.current = socket
    socket.onmessage = (e) => {
      const msg = JSON.parse(e.data)
      if (msg.join) {
        roomStore.getState().requireJoin()
        setJoining(true)
      } else if (msg.error) reportError(msg.error)
      else receive(msg)
    }
    socket.onclose = disconnect
    const offline = () => {
      socket.close()
      disconnect()
    }
    const online = () => socket.reconnect()
    window.addEventListener('offline', offline)
    window.addEventListener('online', online)
    return () => {
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', online)
      socket.onclose = null
      socket.onmessage = null
      socket.close()
    }
  }, [id, version, roomStore, receive, disconnect, reportError])
  if (view && !connected) return <p role="status">Reconnecting…</p>
  if (error && !view) return <p role="alert">{error}</p>
  if (joining)
    return (
      <Entry
        id={id}
        onJoin={() => {
          setJoining(false)
          reconnect(version + 1)
        }}
      />
    )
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
      {view && view.phase !== 'lobby' && (
        <>
          <Round
            key={view.revision}
            v={view}
            ask={(target, rank) =>
              channel.current?.send(
                JSON.stringify({
                  type: 'ask',
                  target,
                  rank,
                  revision: view.revision,
                }),
              )
            }
          />
          <h3>Scoreboard</h3>
          {view.names.map((n, i) => (
            <p key={i}>
              {n} · {view.counts[i]} cards · {view.books[i].length} books{' '}
              {view.books[i].map(face).join(' ')}
            </p>
          ))}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {view && view.phase !== 'playing' && (
        <Lobby
          host={view.seat === 0}
          selected={view.selected}
          count={view.names.length}
          send={(type) =>
            channel.current?.send(
              JSON.stringify({ type, revision: view.revision }),
            )
          }
        />
      )}
    </section>
  )
}
const root = createRootRoute({
  component: () => (
    <main>
      <nav>
        <Link to="/">♣ Teeny Arcade</Link>
      </nav>
      <Outlet />
    </main>
  ),
})
const home = createRoute({
  getParentRoute: () => root,
  path: '/',
  component: Entry,
})
const room = createRoute({
  getParentRoute: () => root,
  path: '/room/$id',
  component: () => {
    const { id } = room.useParams()
    return <RoomScreen key={id} id={id} />
  },
})
const router = createRouter({ routeTree: root.addChildren([home, room]) })
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
createRoot(document.getElementById('root')!).render(
  <RouterProvider router={router} />,
)
