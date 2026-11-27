import { Server, type Connection, type ConnectionContext } from 'partyserver'
import {
  canStart,
  gameOptions,
  isGameId,
  type RoomCommand,
  type Snapshot,
} from '../shared/room-protocol'
import { ask, deal, finished } from './games/go-fish/rules'
import { drop, newBoard } from './games/four/rules'
import { dealHearts, legalHearts, pass, playHeart } from './games/hearts/rules'
import {
  bid,
  dealSpades,
  legalSpades,
  playSpade,
  spadesFinished,
  spadesScore,
} from './games/spades/rules'
import { deal as dealPip, roll, score, pipView } from './games/pip-rally/rules'
import {
  claim,
  dealMahjong,
  discard,
  kong,
  mahjongView,
  win,
} from './games/mahjong/hand'
import { act as holdemAct, holdemView, replayHoldem } from './games/holdem/hand'
import { actNerts, dealNerts, nertsView } from './games/nerts/hand'
import { bsView, dealBs, declare, respond } from './games/bs/hand'
import { applySpyAction, dealSpymaster, spyView } from './games/spymaster/rules'
import { actEuchre, dealEuchre, euchreView } from './games/euchre/hand'
import { actBridge, bridgeView, dealBridge } from './games/bridge/hand'
import { json } from './json'
import { readRoomState, roomPhase, type RoomState } from './room-state'

export type Env = { Room: DurableObjectNamespace<Room>; ASSETS: Fetcher }

export class Room extends Server<Env> {
  static options = { hibernate: true }
  onStart() {
    this.ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS room(id INTEGER PRIMARY KEY,data TEXT)',
    )
  }
  read(): RoomState | undefined {
    const row = this.ctx.storage.sql
      .exec<{ data: string }>('SELECT data FROM room WHERE id=1')
      .toArray()[0]
    return row && readRoomState(row.data)
  }
  save(state: RoomState) {
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO room VALUES(1,?)',
      JSON.stringify(state),
    )
  }
  seat(req: Request, state?: RoomState) {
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
    if (
      state &&
      (roomPhase(state) !== 'lobby' ||
        state.members.length >= gameOptions[state.gameId ?? 'fish'].max)
    )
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
  sendView(conn: Connection<number>, state: RoomState) {
    const g = state.game,
      seat = conn.state!
    const {
      hearts,
      spades,
      pip,
      mahjong,
      holdem,
      nerts,
      bs,
      spy,
      euchre,
      bridge,
    } = state
    conn.send(
      JSON.stringify({
        seat,
        note: state.note ?? '',
        names: state.members.map((m) => m.name),
        gameId: state.gameId ?? null,
        phase: roomPhase(state),
        revision: state.revision ?? 0,
        turn:
          bridge?.turn ??
          euchre?.turn ??
          bs?.turn ??
          holdem?.turn ??
          mahjong?.turn ??
          pip?.turn ??
          spades?.turn ??
          hearts?.turn ??
          state.four?.turn ??
          g?.turn ??
          0,
        four: state.four && {
          board: state.four.board,
          result: state.four.result,
        },
        hearts: hearts && {
          hand: hearts.hands[seat],
          legal: legalHearts(hearts, seat),
          passing: hearts.turn === -1,
          passed: hearts.passes.map(Boolean),
          trick: hearts.trick,
          lastTrick: hearts.lastTrick,
          scores: hearts.scores,
        },
        spades: spades && {
          hand: spades.hands[seat],
          legal: legalSpades(spades, seat),
          bids: spades.bids,
          taken: spades.taken,
          trick: spades.trick,
          lastTrick: spades.lastTrick,
          scores: spadesFinished(spades) ? spadesScore(spades) : undefined,
        },
        pip: pip && pipView(pip),
        mahjong: mahjong && mahjongView(mahjong, seat),
        holdem: holdem && holdemView(holdem, seat),
        nerts: nerts && nertsView(nerts, seat),
        bs: bs && bsView(bs, seat),
        spy: spy && spyView(spy, seat),
        euchre: euchre && euchreView(euchre, seat),
        bridge: bridge && bridgeView(bridge, seat),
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
      const m = JSON.parse(raw) as RoomCommand,
        s = this.read()
      if (typeof conn.state !== 'number') throw Error('Join the room first.')
      if (!s) throw Error('Action unavailable.')
      // Multiple seats can answer the same offer before seeing each other's updates.
      const sameOffer =
        m.type === 'mahjong-claim' &&
        typeof m.offer === 'string' &&
        s.mahjong?.offer?.id === m.offer
      // Nerts validates each layout's sequence and the destination against live state.
      const sameNerts =
        m.type === 'nerts-act' &&
        typeof m.round === 'string' &&
        s.nerts?.id === m.round
      const sameDeclaration =
        m.type === 'bs-respond' &&
        typeof m.id === 'string' &&
        s.bs?.play?.id === m.id
      if (
        m.revision !== (s.revision ?? 0) &&
        !sameOffer &&
        !sameNerts &&
        !sameDeclaration
      )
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
      } else if (m.type === 'drop' && s.four) {
        drop(s.four, conn.state, m.column)
      } else if (m.type === 'pass' && s.hearts) {
        pass(s.hearts, conn.state, m.cards)
      } else if (m.type === 'play' && s.hearts) {
        playHeart(s.hearts, conn.state, m.card)
      } else if (m.type === 'bid' && s.spades) {
        bid(s.spades, conn.state, m.value)
      } else if (m.type === 'play' && s.spades) {
        playSpade(s.spades, conn.state, m.card)
      } else if (m.type === 'roll' && s.pip) {
        roll(s.pip, conn.state, m.hold)
      } else if (m.type === 'score' && s.pip) {
        score(s.pip, conn.state, m.category)
      } else if (m.type === 'mahjong-discard' && s.mahjong) {
        discard(s.mahjong, conn.state, m.tile)
      } else if (m.type === 'mahjong-claim' && s.mahjong) {
        claim(s.mahjong, conn.state, m.offer, m.choice)
      } else if (m.type === 'mahjong-kong' && s.mahjong) {
        kong(s.mahjong, conn.state, m.tile)
      } else if (m.type === 'mahjong-win' && s.mahjong) {
        win(s.mahjong, conn.state)
      } else if (m.type === 'holdem-act' && s.holdem) {
        holdemAct(s.holdem, conn.state, m.move)
      } else if (m.type === 'nerts-act' && s.nerts) {
        actNerts(s.nerts, conn.state, m.round, m.sequence, m.move)
      } else if (m.type === 'bs-declare' && s.bs) {
        declare(s.bs, conn.state, m.cards)
      } else if (m.type === 'bs-respond' && s.bs) {
        respond(s.bs, conn.state, m.id, m.choice)
      } else if (
        s.spy &&
        (m.type === 'spy-clue' ||
          m.type === 'spy-guess' ||
          m.type === 'spy-end' ||
          m.type === 'spy-color')
      ) {
        applySpyAction(s.spy, conn.state, m)
      } else if (m.type === 'euchre-act' && s.euchre) {
        actEuchre(s.euchre, conn.state, m.move)
      } else if (m.type === 'bridge-act' && s.bridge) {
        actBridge(s.bridge, conn.state, m.move)
      } else if (conn.state !== 0 || roomPhase(s) === 'playing') {
        throw Error('Action unavailable.')
      } else if (m.type === 'select' && isGameId(m.gameId)) {
        if (m.gameId !== s.gameId) {
          s.game = undefined
          s.four = undefined
          s.hearts = undefined
          s.spades = undefined
          s.pip = undefined
          s.mahjong = undefined
          s.holdem = undefined
          s.nerts = undefined
          s.bs = undefined
          s.spy = undefined
          s.euchre = undefined
          s.bridge = undefined
          s.note = undefined
        }
        s.gameId = m.gameId
      } else if (
        m.type === 'start' &&
        s.gameId &&
        canStart(s.gameId, s.members.length)
      ) {
        switch (s.gameId) {
          case 'four':
            s.four = newBoard()
            break
          case 'hearts':
            s.hearts = dealHearts()
            break
          case 'spades':
            s.spades = dealSpades()
            break
          case 'pip-rally':
            s.pip = dealPip(s.members.length)
            break
          case 'mahjong':
            s.mahjong = dealMahjong(s.mahjong)
            break
          case 'holdem':
            s.holdem = replayHoldem(s.holdem)
            break
          case 'nerts':
            s.nerts = dealNerts(s.nerts)
            break
          case 'bs':
            s.bs = dealBs()
            break
          case 'spymaster':
            s.spy = dealSpymaster(s.spy?.colors)
            break
          case 'euchre':
            s.euchre = dealEuchre(s.euchre)
            break
          case 'bridge':
            s.bridge = dealBridge(s.bridge)
            break
          case 'fish':
            s.game = deal(s.members.length)
            s.note = 'The cards are dealt.'
            break
        }
      } else {
        throw Error('Choose a game and invite the required number of players.')
      }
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
