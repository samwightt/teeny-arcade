import React, { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'

export function RoomEntry({ id, onJoin }: { id?: string; onJoin?: () => void }) {
  const [name, setName] = useState(''),
    [error, setError] = useState('')
  const nav = useNavigate()
  return (
    <section className="entry">
      <h1>{id ? 'Pull up a chair.' : 'Game night, anyone?'}</h1>
      <p>
        {id
          ? 'Choose a name to join this table.'
          : 'Create a room, choose a game, and invite your friends.'}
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
