import { json } from './json'
import type { Env } from './Room'

export { Room } from './Room'

export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url)
    if (req.headers.get('Origin') !== url.origin)
      return json({ error: 'Invalid origin.' }, 403)
    const create = url.pathname === '/api/rooms' && req.method === 'POST'
    const socket = /^\/parties\/room\/([a-f0-9-]{36})$/.exec(url.pathname)
    const join = /^\/api\/rooms\/([a-f0-9-]{36})$/.exec(url.pathname)
    if (
      !create &&
      !(join && req.method === 'POST') &&
      !(socket && req.headers.get('Upgrade')?.toLowerCase() === 'websocket')
    )
      return json({ error: 'Room not found.' }, 404)
    const id = create ? crypto.randomUUID() : (join ?? socket)![1]
    const internal = new URL(
      create ? '/create' : join ? '/join' : '/socket',
      url.origin,
    )
    const headers = new Headers()
    headers.set('Cookie', req.headers.get('Cookie') ?? '')
    if (create || join) {
      const body = await req.json<{ name?: unknown }>().catch(() => null)
      if (typeof body?.name !== 'string')
        return json({ error: 'Name required.' }, 400)
      internal.searchParams.set('name', body.name)
    } else {
      headers.set('Upgrade', 'websocket')
      headers.set('Cookie', req.headers.get('Cookie') ?? '')
    }
    return env.Room.getByName(id).fetch(
      new Request(internal, { method: req.method, headers }),
    )
  },
}
