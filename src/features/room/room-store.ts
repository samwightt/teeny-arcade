import { createStore } from 'zustand/vanilla'
import type { Snapshot } from '../../../shared/room-protocol'

type RoomState = {
  error: string
  reportError: (message: string) => void
  connected: boolean
  disconnect: () => void
  requireJoin: () => void
  view?: Snapshot
  receive: (view: Snapshot) => void
}

export function createRoomStore() {
  return createStore<RoomState>((set) => ({
    error: '',
    reportError: (error) => set({ error }),
    connected: false,
    requireJoin: () => set({ view: undefined, connected: true, error: '' }),
    disconnect: () => set({ connected: false }),
    receive: (view) => set({ view, connected: true, error: '' }),
  }))
}
