import React from 'react'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
} from '@tanstack/react-router'
import { RoomEntry } from '../features/room/RoomEntry'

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
  component: RoomEntry,
})
const room = createRoute({
  getParentRoute: () => root,
  path: '/room/$id',
}).lazy(() => import('./room.lazy').then((module) => module.Route))
export const router = createRouter({ routeTree: root.addChildren([home, room]) })
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
