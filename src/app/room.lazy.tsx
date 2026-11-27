import React from 'react'
import { createLazyRoute } from '@tanstack/react-router'
import { RoomScreen } from '../features/room/RoomScreen'

export const Route = createLazyRoute('/room/$id')({
  component: RoomRoute,
})

function RoomRoute() {
  const { id } = Route.useParams()
  return <RoomScreen key={id} id={id} />
}
