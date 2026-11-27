import { useEffect, useRef, useState } from 'react'
import PartySocket from 'partysocket'
import { useStore } from 'zustand'
import type {
  RoomAction,
  RoomCommand,
  RoomMessage,
} from '../../../shared/room-protocol'
import { createRoomStore } from './room-store'

export function useRoomSocket(id: string) {
  const [roomStore] = useState(createRoomStore)
  const { view, connected, error, reportError } = useStore(roomStore)
  const [joining, setJoining] = useState(false)
  const [version, setVersion] = useState(0)
  const channel = useRef<PartySocket | null>(null)

  useEffect(() => {
    const { requireJoin, disconnect, receive, reportError } = roomStore.getState()
    const socket = new PartySocket({
      host: location.host,
      room: id,
      party: 'room',
    })
    channel.current = socket
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as RoomMessage
      if ('join' in message) {
        requireJoin()
        setJoining(true)
      } else if ('error' in message) reportError(message.error)
      else receive(message)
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
      channel.current = null
    }
  }, [id, version, roomStore])

  function rejoin() {
    setJoining(false)
    setVersion((current) => current + 1)
  }

  function send(action: RoomAction) {
    if (!view) return
    const command: RoomCommand = { ...action, revision: view.revision }
    channel.current?.send(JSON.stringify(command))
  }

  return { view, connected, error, reportError, joining, rejoin, send }
}
