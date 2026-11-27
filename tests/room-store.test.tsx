// @vitest-environment jsdom
import React from 'react'
import { act, render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { useStore } from 'zustand'
import { createRoomStore } from '../src/features/room/room-store'
import type { Snapshot } from '../shared/room-protocol'

const snapshot: Snapshot = {
  seat: 0,
  names: ['Sam', 'Jo'],
  gameId: 'fish',
  phase: 'playing',
  revision: 2,
  turn: 0,
  stock: 38,
  hand: [1, 3, 4, 7, 8, 10, 13],
  counts: [7, 7],
  books: [[], []],
  note: 'The cards are dealt.',
}

test('a private snapshot updates subscribers only in its own room', () => {
  const first = createRoomStore()
  const second = createRoomStore()
  function Hand({ room }: { room: typeof first }) {
    const hand = useStore(room, (state) => state.view?.hand)
    return <output>{hand?.join(',') ?? 'Waiting'}</output>
  }
  const a = render(<Hand room={first} />)
  const b = render(<Hand room={second} />)
  act(() => first.getState().receive(snapshot))
  expect(a.container.textContent).toBe('1,3,4,7,8,10,13')
  expect(b.container.textContent).toBe('Waiting')
})

test('losing a connection preserves the last snapshot in the affected room', () => {
  const first = createRoomStore()
  const second = createRoomStore()
  first.getState().receive(snapshot)
  second.getState().receive(snapshot)
  expect(first.getState().connected).toBe(true)
  first.getState().disconnect()
  expect(first.getState().connected).toBe(false)
  expect(first.getState().view).toEqual(snapshot)
  expect(second.getState().connected).toBe(true)
})

test('a room error keeps the hand and clears on the next server snapshot', () => {
  const room = createRoomStore()
  const other = createRoomStore()
  room.getState().receive(snapshot)
  room.getState().reportError('Action unavailable.')
  expect(room.getState().error).toBe('Action unavailable.')
  expect(room.getState().view).toBe(snapshot)
  expect(other.getState().error).toBe('')
  room.getState().receive({ ...snapshot, revision: 3 })
  expect(room.getState().error).toBe('')
})

test('a join prompt on reconnect drops the former seat’s snapshot', () => {
  const room = createRoomStore()
  room.getState().receive(snapshot)
  room.getState().disconnect()
  room.getState().requireJoin()
  expect(room.getState().view).toBeUndefined()
  expect(room.getState().connected).toBe(true)
})
