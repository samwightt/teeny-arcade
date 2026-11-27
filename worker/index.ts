import { ask, deal, type Game } from './game'
import { Server, type Connection, type ConnectionContext } from 'partyserver'
type Env = { Room: DurableObjectNamespace<Room>; ASSETS: Fetcher }
type Member = { name: string; key: string }
type State = {
  members: Member[]
  selected?: boolean
  game?: Game
  revision?: number
  note?: string
}
export type Snapshot = {
  note: string
  seat: number
  names: string[]
  selected: boolean
  phase: 'lobby' | 'playing' | 'finished'
  revision: number
  turn: number
  stock: number
  hand: number[]
  counts: number[]
  books: number[][]
}
const json = (body: unknown, status = 200, headers = {}) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  })
function finished(g: Game) {
  return g.seats.every((s) => !s.hand.length) && !g.pond.length
}
export class Room extends Server<Env> {
  static options = { hibernate: true }
  onStart() {
    this.ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS room(id INTEGER PRIMARY KEY,data TEXT)',
    )
  }
  read(): State | undefined {
    const row = this.ctx.storage.sql
      .exec<{ data: string }>('SELECT data FROM room WHERE id=1')
      .toArray()[0]
    return row && JSON.parse(row.data)
  }
  save(state: State) {
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO room VALUES(1,?)',
      JSON.stringify(state),
    )
  }
  seat(req: Request, state?: State) {
    const cookie = req.headers
      .get('Cookie')
      ?.split(/;\s*/)
      .find((c) => c.startsWith('seat-' + this.name + '='))
      ?.split('=')[1]
    return state?.members.findIndex((m) => m.key === cookie) ?? -1
  }
  onRequest(req: Request) {
    const url = new URL(req.url)
    const name = url.searchParams.get('name')?.trim()
    if (!name || name.length > 24)
      return json({ error: 'Enter a name of 1–24 characters.' }, 400)
    const state = this.read()
    if (url.pathname === '/join' && !state)
      return json({ error: 'Room not found.' }, 404)
    if (state && this.seat(req, state) >= 0) return json({ id: this.name })
    if (state && (state.game || state.members.length >= 4))
      return json({ error: 'Table is full.' }, 409)
    const key = crypto.randomUUID()
    const updated = {
      ...state,
      members: [...(state?.members ?? []), { name, key }],
    }
    this.save(updated)
    for (const c of this.getConnections<number>())
      if (typeof c.state === 'number') this.sendView(c, updated)
    return json({ id: this.name }, 201, {
      'Set-Cookie':
        'seat-' +
        this.name +
        '=' +
        key +
        '; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000' +
        (url.protocol === 'https:' ? '; Secure' : ''),
    })
  }
  sendView(conn: Connection<number>, state: State) {
    const g = state.game,
      seat = conn.state!
    conn.send(
      JSON.stringify({
        seat,
        note: state.note ?? '',
        names: state.members.map((m) => m.name),
        selected: !!state.selected,
        phase: !g ? 'lobby' : finished(g) ? 'finished' : 'playing',
        revision: state.revision ?? 0,
        turn: g?.turn ?? 0,
        stock: g?.pond.length ?? 0,
        hand: g?.seats[seat].hand ?? [],
        counts: g?.seats.map((s) => s.hand.length) ?? [],
        books: g?.seats.map((s) => s.books) ?? [],
      } satisfies Snapshot),
    )
  }
  onMessage(conn: Connection<number>, raw: unknown) {
    try {
      if (typeof raw !== 'string' || raw.length > 512)
        throw Error('Invalid message.')
      const m = JSON.parse(raw),
        s = this.read()
      if (typeof conn.state !== 'number') throw Error('Join the room first.')
      if (!s || m.revision !== (s.revision ?? 0))
        throw Error('Action unavailable.')
      if (m.type === 'ask' && s.game && !finished(s.game)) {
        const count = ask(s.game, conn.state, m.target, m.rank)
        const rank =
          ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' } as Record<number, string>)[
            m.rank
          ] ?? m.rank
        s.note =
          s.members[conn.state].name +
          ' asked ' +
          s.members[m.target].name +
          ' for ' +
          rank +
          '. ' +
          (count ? 'Received ' + count + '.' : 'Go fish!')
      } else if (conn.state !== 0 || (s.game && !finished(s.game)))
        throw Error('Action unavailable.')
      else if (m.type === 'select') s.selected = true
      else if (m.type === 'start' && s.selected && s.members.length >= 2) {
        s.game = deal(s.members.length)
        s.note = 'The cards are dealt.'
      } else throw Error('Choose a game and invite another player.')
      s.revision = (s.revision ?? 0) + 1
      this.save(s)
      for (const c of this.getConnections<number>())
        if (typeof c.state === 'number') this.sendView(c, s)
    } catch (e) {
      conn.send(JSON.stringify({ error: (e as Error).message }))
    }
  }
  onConnect(conn: Connection<number>, ctx: ConnectionContext) {
    const state = this.read(),
      seat = this.seat(ctx.request, state)
    if (!state || seat < 0) {
      conn.send(
        JSON.stringify(state ? { join: true } : { error: 'Room not found.' }),
      )
      return
    }
    conn.setState(seat)
    this.sendView(conn, state)
  }
}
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
