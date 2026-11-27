import { test, beforeAll, afterAll, expect } from 'vitest'
import { chromium, type Browser, type Page } from '@playwright/test'
const base = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:8791'
let browser: Browser
beforeAll(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
})
afterAll(async () => {
  await browser?.close()
})
async function create(page: Page) {
  await page.goto(base)
  await page.getByLabel('Your name').fill('Sam')
  await page.getByRole('button', { name: 'Create room' }).click()
  await page.waitForURL(/\/room\/[a-f0-9-]{36}$/)
}
test('create a named host seat from home', async () => {
  const page = await browser.newPage()
  page.setDefaultTimeout(3500)
  await create(page)
  await page.getByText('Sam · Host').waitFor()
  await page.close()
})
async function join(page: Page, url: string, name: string) {
  await page.goto(url)
  await page.getByLabel('Your name').fill(name)
  await page.getByRole('button', { name: 'Join room' }).click()
  await page.getByText(name, { exact: true }).waitFor()
}
test('an independent visitor joins by invite and both seats survive reload', async () => {
  const host = await browser.newPage(),
    guest = await browser.newPage()
  host.setDefaultTimeout(4000)
  guest.setDefaultTimeout(4000)
  await create(host)
  await join(guest, host.url(), 'Jo')
  await host.getByText('Jo', { exact: true }).waitFor()
  await guest.reload()
  await guest.getByText('Jo', { exact: true }).waitFor()
  expect(await guest.context().cookies()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ httpOnly: true, sameSite: 'Strict' }),
    ]),
  )
  await host.close()
  await guest.close()
})
async function four() {
  const pages = await Promise.all(
    Array.from({ length: 4 }, () =>
      browser.newPage({ viewport: { width: 390, height: 844 } }),
    ),
  )
  const states: any[] = []
  for (const [i, p] of pages.entries()) {
    p.setDefaultTimeout(4500)
    p.on('websocket', (ws) =>
      ws.on('framereceived', (f) => {
        try {
          const snap = JSON.parse(String(f.payload))
          if (snap.names) states[i] = snap
        } catch {
          /* Vite HMR */
        }
      }),
    )
  }
  await create(pages[0])
  for (let i = 1; i < 4; i++)
    await join(pages[i], pages[0].url(), 'Player ' + i)
  await pages[0].getByLabel('Game', { exact: true }).selectOption('fish')
  await pages[0].getByRole('button', { name: 'Start round' }).click()
  await expect.poll(() => states.every((s) => s?.hand?.length > 0)).toBe(true)
  return { pages, states }
}
test('four seats receive only their own private deal over live sockets', async () => {
  const { pages, states } = await four()
  for (const [seat, state] of states.entries()) {
    expect(state.seat).toBe(seat)
    expect(Object.keys(state).sort()).toEqual(
      [
        'books',
        'counts',
        'hand',
        'names',
        'note',
        'phase',
        'revision',
        'seat',
        'gameId',
        'stock',
        'turn',
      ].sort(),
    )
    expect(state.stock).toBe(32)
    expect(state.counts).toEqual(states.map((s) => s.hand.length))
    expect(state.hand.length + 4 * state.books[seat].length).toBe(5)
    expect(state.phase).toBe('playing')
  }
  await Promise.all(pages.map((p) => p.close()))
})
test('play a complete round, reclaim the private hand, and redeal in the same room', async () => {
  const { pages, states } = await four()
  const url = pages[0].url(),
    previous = states[1]
  states[1] = undefined
  await pages[1].reload()
  await expect.poll(() => states[1]).toEqual(previous)
  let asks = 0
  while (states[0].phase === 'playing') {
    expect(++asks).toBeLessThan(400)
    const { turn, revision } = states[0],
      active = states[turn],
      page = pages[turn]
    const opponents = states.filter((s) => s.seat !== turn && s.hand.length)
    const opponent =
      opponents.find((s) =>
        s.hand.some((r: number) => active.hand.includes(r)),
      ) ?? opponents[asks % opponents.length]
    const rank =
      active.hand.find((r: number) => opponent.hand.includes(r)) ??
      active.hand[asks % active.hand.length]
    await page
      .getByLabel('Opponent', { exact: true })
      .selectOption(String(opponent.seat))
    await page.getByLabel('Rank', { exact: true }).selectOption(String(rank))
    await page.getByRole('button', { name: 'Ask for cards' }).click()
    await expect
      .poll(() => states.every((s) => s.revision === revision + 1), {
        interval: 10,
      })
      .toBe(true)
  }
  expect(states[0].books.flat().length).toBe(13)
  await pages[0].getByRole('heading', { name: 'Round complete' }).waitFor()
  await pages[0].getByText(/won with|tied with/).waitFor()
  await pages[0].getByRole('button', { name: 'Start round' }).click()
  await expect
    .poll(() => states.every((s) => s.phase === 'playing' && s.stock === 32))
    .toBe(true)
  expect(pages[0].url()).toBe(url)
  await Promise.all(pages.map((p) => p.close()))
})
test('Vite compiles the lobby with React Compiler', async () => {
  const code = await (await fetch(base + '/src/features/room/Lobby.tsx')).text()
  expect(code.includes('react.memo_cache_sentinel')).toBe(true)
})
test('the copy button shares a clean invite without the host credential', async () => {
  const ctx = await browser.newContext({
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const page = await ctx.newPage()
  page.setDefaultTimeout(3500)
  await create(page)
  await page.getByRole('button', { name: 'Copy invite link' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    page.url(),
  )
  expect(new URL(page.url()).search + new URL(page.url()).hash).toBe('')
  await ctx.close()
})
test('mobile entry fits the viewport and provides a touch-sized create button', async () => {
  const p = await browser.newPage({ viewport: { width: 320, height: 640 } })
  await p.goto(base)
  const button = p.getByRole('button', { name: 'Create room' })
  const rect = await button.boundingBox()
  expect(rect!.height).toBeGreaterThanOrEqual(44)
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await p.close()
})
test('a lost game socket reconnects to the same private seat without reloading', async () => {
  const { pages, states } = await four()
  const p = pages[2],
    before = states[2]
  // Toggle Chromium network connectivity, independently of any other seat.
  await p.context().setOffline(true)
  await p.getByText('Reconnecting…', { exact: true }).waitFor()
  states[2] = undefined
  await p.context().setOffline(false)
  await expect.poll(() => states[2], { timeout: 20000 }).toEqual(before)
  await Promise.all(pages.map((p) => p.close()))
})
test('the table announces the public result of an ask', async () => {
  const { pages, states } = await four()
  const host = pages[0],
    rank = states[0].hand[0]
  await host.getByLabel('Rank', { exact: true }).selectOption(String(rank))
  await host.getByLabel('Opponent', { exact: true }).selectOption('1')
  await host.getByRole('button', { name: 'Ask for cards' }).click()
  await pages[3].getByText(/Sam asked Player 1/).waitFor()
  await Promise.all(pages.map((p) => p.close()))
})
test('an invite alone cannot read or control an occupied table', async () => {
  const { pages, states } = await four()
  const guest = await browser.newPage()
  await guest.goto(pages[0].url())
  const messages = await guest.evaluate(async () => {
    const path = location.pathname.replace('/room/', '/parties/room/')
    const ws = new WebSocket('ws://' + location.host + path)
    const received: unknown[] = []
    return await new Promise<unknown[]>((resolve) => {
      ws.onmessage = (e) => {
        received.push(JSON.parse(e.data))
        if (received.length === 1)
          ws.send(JSON.stringify({ type: 'start', revision: 0 }))
        else {
          ws.close()
          resolve(received)
        }
      }
    })
  })
  expect(messages).toEqual([{ join: true }, { error: 'Join the room first.' }])
  expect(states.every((s) => s.phase === 'playing')).toBe(true)
  await guest.close()
  await Promise.all(pages.map((p) => p.close()))
})

test('the host selection sends and persists the Go Fish game ID', async () => {
  const host = await browser.newPage()
  const sent: unknown[] = []
  const received: unknown[] = []
  host.on('websocket', (socket) => {
    if (!new URL(socket.url()).pathname.startsWith('/parties/room/')) return
    socket.on('framesent', ({ payload }) => sent.push(JSON.parse(String(payload))))
    socket.on('framereceived', ({ payload }) => received.push(JSON.parse(String(payload))))
  })
  try {
    await create(host)
    await host.getByLabel('Game', { exact: true }).selectOption('fish')
    await expect.poll(() => sent).toContainEqual({
      type: 'select',
      gameId: 'fish',
      revision: 0,
    })
    const selection = expect.objectContaining({
      gameId: 'fish',
      phase: 'lobby',
      revision: 1,
    })
    await expect.poll(() => received).toContainEqual(selection)
    received.length = 0
    await host.reload()
    await expect.poll(() => received).toContainEqual(selection)
  } finally {
    await host.close()
  }
})

test.skipIf(Boolean(process.env.TEST_BASE_URL))(
  'the room route loads only when entered',
  async () => {
    const page = await browser.newPage()
    try {
      const roomModule = /\/src\/app\/room\.lazy\.tsx(?:\?|$)/
      const requested: string[] = []
      page.on('request', (request) => requested.push(request.url()))
      await page.goto(base)
      await page.getByLabel('Your name').fill('Sam')
      expect(requested.some((url) => roomModule.test(url))).toBe(false)

      await page.getByRole('button', { name: 'Create room' }).click()
      await page.getByText('Sam · Host').waitFor()
      expect(requested.some((url) => roomModule.test(url))).toBe(true)
    } finally {
      await page.close()
    }
  },
)

test('two independent seats finish Four in a Row, reconnect, and replay', async () => {
  const host = await browser.newPage()
  const guest = await browser.newPage()
  try {
    host.setDefaultTimeout(4000)
    guest.setDefaultTimeout(4000)
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('four')
    await join(guest, url, 'Jo')
    await host.getByRole('button', { name: 'Start round' }).click()
    await guest.getByText('Sam’s turn.').waitFor()
    await host.getByRole('button', { name: 'Drop in column 1' }).click()
    await guest.reload()
    await guest.getByText('Your turn.').waitFor()
    for (const column of [1, 2, 3]) {
      await guest
        .getByRole('button', { name: 'Drop in column ' + column })
        .click()
      await host
        .getByRole('button', { name: 'Drop in column ' + (column + 1) })
        .click()
    }
    await guest.getByText('Sam wins.').waitFor()
    await host.getByText('Sam wins.').waitFor()
    await host.getByRole('button', { name: 'Start round' }).click()
    await guest.getByText('Sam’s turn.').waitFor()
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all([host.close(), guest.close()])
  }
})

async function monitoredTable(count = 4) {
  const pages = await Promise.all(
    Array.from({ length: count }, () => browser.newPage()),
  )
  const states: import('../shared/room-protocol').Snapshot[] = []
  for (const [seat, page] of pages.entries()) {
    page.setDefaultTimeout(4500)
    page.on('websocket', (socket) => {
      if (!new URL(socket.url()).pathname.startsWith('/parties/room/')) return
      socket.on('framereceived', ({ payload }) => {
        const message = JSON.parse(String(payload))
        if (message.names) states[seat] = message
      })
    })
  }
  const synced = (revision: number) =>
    expect
      .poll(() => pages.every((_, i) => states[i]?.revision === revision), {
        interval: 10,
        timeout: 5000,
      })
      .toBe(true)
  return { pages, states, synced }
}

test('four private Hearts seats pass, finish, and replay after reload', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('hearts')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(2)
    for (const state of states) {
      expect(state.hearts?.hand).toHaveLength(13)
      expect(Object.keys(state.hearts!).sort()).toEqual(
        [
          'passing',
          'passed',
          'hand',
          'legal',
          'trick',
          'lastTrick',
          'scores',
        ].sort(),
      )
    }
    expect(new Set(states.flatMap((state) => state.hearts!.hand)).size).toBe(52)
    const restored = states[2]
    await pages[2].reload()
    await pages[2].getByRole('heading', { name: 'Hearts' }).waitFor()
    expect(states[2]).toEqual(restored)
    for (const [seat, page] of pages.entries()) {
      const cards = states[seat].hearts!.hand.slice(0, 3)
      for (const card of cards)
        await page.locator(`button[data-card="${card}"]`).click()
      await page.getByRole('button', { name: 'Pass cards left' }).click()
      await synced(3 + seat)
    }
    for (let play = 0; play < 52; play++) {
      const { turn, revision } = states[0]
      const card = states[turn].hearts!.legal[0]
      await pages[turn].locator(`button[data-card="${card}"]`).click()
      await synced(revision + 1)
    }
    expect(states.every((state) => state.phase === 'finished')).toBe(true)
    await host.getByText(/wins\.|tie for first\./).waitFor()
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(59)
    expect(states.every((state) => state.hearts?.passing)).toBe(true)
    expect(await host.locator('[aria-pressed="true"]').count()).toBe(0)
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('four independent Spades seats bid, finish, reconnect, and replay', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('spades')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(2)
    for (const state of states) {
      expect(state.spades?.hand).toHaveLength(13)
      expect(Object.keys(state.spades!).sort()).toEqual(
        ['bids', 'taken', 'hand', 'legal', 'trick', 'lastTrick'].sort(),
      )
    }
    expect(new Set(states.flatMap((state) => state.spades!.hand)).size).toBe(52)
    for (const [seat, page] of pages.entries()) {
      await page.getByLabel('Tricks to bid').selectOption(String(seat))
      await page.getByRole('button', { name: 'Submit bid' }).click()
      await synced(3 + seat)
    }
    const before = states[2]
    await pages[2].reload()
    await pages[2].getByRole('heading', { name: 'Spades' }).waitFor()
    expect(states[2]).toEqual(before)
    for (let play = 0; play < 52; play++) {
      const { turn, revision } = states[0]
      const card = states[turn].spades!.legal[0]
      await pages[turn].locator(`button[data-card="${card}"]`).click()
      await synced(revision + 1)
    }
    expect(states.every((state) => state.phase === 'finished')).toBe(true)
    expect(states[0].spades!.scores).toHaveLength(2)
    await host.getByText(/ win\.|Teams tie\./).waitFor()
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(59)
    expect(
      states.every((state) => state.spades?.bids.every((bid) => bid === null)),
    ).toBe(true)
    await host.getByText('Your bid.').waitFor()
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('Pip Rally plays a complete two-browser game, restores a roll, and replays', async () => {
  const { pages, states, synced } = await monitoredTable(2)
  const [host, guest] = pages
  let revision = 2
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('pip-rally')
    expect(
      await host.getByRole('button', { name: 'Start round' }).isDisabled(),
    ).toBe(true)
    await join(guest, url, 'Jo')
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(revision)
    expect(
      await guest
        .getByRole('button', { name: 'Roll dice', exact: true })
        .isDisabled(),
    ).toBe(true)

    for (let turn = 0; turn < 26; turn++) {
      const seat = turn % 2
      const page = pages[seat]
      await page.getByRole('button', { name: 'Roll dice', exact: true }).click()
      await synced(++revision)
      if (turn === 0) {
        const face = states[0].pip!.dice[0]
        const die = host.getByRole('button', { name: 'Die 1, showing ' + face })
        await die.click()
        await host.getByRole('button', { name: 'Roll unheld dice' }).click()
        await synced(++revision)
        expect(states[0].pip!.dice[0]).toBe(face)
        await host.getByRole('button', { name: 'Roll unheld dice' }).click()
        await synced(++revision)
        expect(states[1].pip!.dice[0]).toBe(face)
        const before = states[0]
        await host.reload()
        await host.getByText('Your turn. 3 of 3 rolls used.').waitFor()
        expect(states[0]).toEqual(before)
        expect(
          await host
            .getByRole('button', { name: 'Roll unheld dice' })
            .isDisabled(),
        ).toBe(true)
      }
      const choice = page
        .getByRole('button', { name: /^Score .+ for \d+ points$/ })
        .first()
      await choice.click()
      await synced(++revision)
    }

    expect(states[0].phase).toBe('finished')
    expect(states[1].pip).toEqual(states[0].pip)
    for (const card of states[0].pip!.cards) {
      expect(Object.keys(card.scores)).toHaveLength(13)
      expect(card.total).toBe(
        Object.values(card.scores).reduce((sum, points) => sum + points, 0) +
          card.upperBonus +
          card.repeatBonus,
      )
    }
    await guest.getByText(/(?:wins|tie) with \d+ points\./).waitFor()
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(++revision)
    expect(states[0].pip!.cards.every((card) => card.total === 0)).toBe(true)
    expect(states[0].pip!.dice).toEqual([])
    await host.getByRole('button', { name: 'Roll dice', exact: true }).waitFor()
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('four Mahjong seats play a full hand with private racks, reconnect, and replay', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  let revision = 2
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('mahjong')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(revision)
    for (const [seat, state] of states.entries()) {
      const view = state.mahjong!
      expect(view.hand).toHaveLength(seat === 0 ? 14 : 13)
      expect(view.counts).toEqual([14, 13, 13, 13])
      expect(view).not.toHaveProperty('hands')
      expect(view).not.toHaveProperty('wall')
      expect(
        await pages[seat].getByRole('button', { name: /^Discard / }).count(),
      ).toBe(view.counts[seat])
    }
    const before = states[2]
    await pages[2].reload()
    await pages[2].getByRole('heading', { name: 'Hong Kong Mahjong' }).waitFor()
    expect(states[2]).toEqual(before)

    for (let step = 0; states[0].phase === 'playing'; step++) {
      expect(step).toBeLessThan(280)
      const table = states[0].mahjong!
      if (table.offer) {
        const actions = states.flatMap((state, seat) => {
          const options = state.mahjong!.claims
          if (!options.length) return []
          const choice =
            ['win', 'kong', 'pung'].find((id) =>
              options.some((option) => option.id === id),
            ) ?? options[0].id
          return [pages[seat].locator(`button[data-claim="${choice}"]`).click()]
        })
        expect(actions.length).toBeGreaterThan(0)
        await Promise.all(actions)
        revision += actions.length
      } else {
        const page = pages[table.turn]
        const own = states[table.turn].mahjong!
        if (own.canWin)
          await page.getByRole('button', { name: 'Declare win' }).click()
        else if (own.kongs.length)
          await page
            .getByRole('button', { name: /^Declare kong/ })
            .first()
            .click()
        else {
          const value = (tile: number) =>
            own.hand.reduce((sum, other) => {
              if (tile === other) return sum + 5
              if (
                tile < 27 &&
                Math.floor(tile / 9) === Math.floor(other / 9) &&
                Math.abs(tile - other) <= 2
              )
                return sum + 3 - Math.abs(tile - other)
              return sum
            }, 0)
          const tile = [...own.discardable].sort(
            (a, b) => value(a) - value(b),
          )[0]
          await page.locator(`button[data-tile="${tile}"]`).first().click()
        }
        revision++
      }
      await synced(revision)
    }
    const { result, totals } = states[0].mahjong!
    expect(states.every((state) => state.phase === 'finished')).toBe(true)
    expect(totals.reduce((sum, points) => sum + points, 0)).toBe(0)
    if (result?.kind === 'win') {
      expect(result.payments[result.winner]).toBeGreaterThan(0)
      await pages[3].getByRole('heading', { name: 'Winning tiles' }).waitFor()
    } else {
      expect(result?.kind).toBe('draw')
      await pages[3].getByText('Wall exhausted. Draw.').waitFor()
    }
    console.info('Mahjong browser result:', result?.kind)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(++revision)
    expect(states[0].mahjong!.remaining).toBe(83)
    expect(states[0].mahjong!.totals).toEqual(totals)
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('four Hold’em players keep private cards, replay, and run out all-in side pots', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  let revision = 2
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('holdem')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(revision)
    expect(new Set(states.flatMap((state) => state.holdem!.hole)).size).toBe(8)
    for (const state of states) {
      expect(state.holdem!.hole).toHaveLength(2)
      expect(
        state.holdem!.players.every((player) => !Object.hasOwn(player, 'hole')),
      ).toBe(true)
    }
    const before = states[3]
    await pages[3].reload()
    await pages[3].getByRole('button', { name: 'Call 2' }).waitFor()
    expect(states[3]).toEqual(before)

    for (const seat of [3, 0, 1]) {
      await pages[seat]
        .getByRole('button', { name: 'Fold', exact: true })
        .click()
      await synced(++revision)
    }
    expect(states[0].holdem!.result?.revealed).toEqual([null, null, null, null])
    expect(states[0].holdem!.players.map((player) => player.stack)).toEqual([
      100, 99, 101, 100,
    ])
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(++revision)
    expect(states[0].holdem!.button).toBe(1)

    for (let action = 0; action < 4; action++) {
      const seat = states[0].turn
      const { actions } = states[seat].holdem!
      if (actions!.raise) {
        await pages[seat]
          .getByLabel('Total bet this street')
          .fill(String(actions!.raise.max))
        await pages[seat]
          .getByRole('button', { name: 'Raise', exact: true })
          .click()
      } else await pages[seat].getByRole('button', { name: /^Call / }).click()
      await synced(++revision)
    }
    const { result, board, players } = states[0].holdem!
    expect(states.every((state) => state.phase === 'finished')).toBe(true)
    expect(board).toHaveLength(5)
    expect(result!.pots.map((pot) => pot.chips)).toEqual([396, 3])
    expect(result!.refunds).toEqual([{ seat: 2, chips: 1 }])
    expect(players.reduce((sum, player) => sum + player.stack, 0)).toBe(400)
    await pages[3].getByRole('heading', { name: 'Showdown' }).waitFor()
    await pages[3].getByText(/Side pot 1 · 3 chips/).waitFor()
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(++revision)
    const replay = states[0].holdem!
    const funded = [2, 3, 0, 1].filter((seat) => players[seat].stack > 0)
    expect(replay.button).toBe(funded.length < 2 ? 0 : funded[0])
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('four simultaneous Nerts players move cards, score a full hand, and replay', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  let revision = 2
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('nerts')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(revision)
    for (const [seat, state] of states.entries()) {
      expect(Math.floor(state.nerts!.nertsTop! / 52)).toBe(seat)
      expect(
        state
          .nerts!.work.flat()
          .every((card) => Math.floor(card / 52) === seat),
      ).toBe(true)
      expect(state.nerts).not.toHaveProperty('stock')
    }
    await Promise.all(
      pages.map((page) =>
        page.getByRole('button', { name: 'Turn stock (35)' }).click(),
      ),
    )
    await synced((revision += 4))
    expect(states.map((state) => state.nerts!.sequence)).toEqual([1, 1, 1, 1])
    expect(states.map((state) => state.nerts!.stockCount)).toEqual([
      32, 32, 32, 32,
    ])
    const before = states[2]
    await pages[2].reload()
    await pages[2]
      .getByRole('heading', { name: 'Nerts', exact: true })
      .waitFor()
    expect(states[2]).toEqual(before)

    const foundationPoints = [0, 0, 0, 0]
    let idle = 0
    let rotated = false
    for (let step = 0; states[0].phase === 'playing' && step < 240; step++) {
      const caller = states.findIndex(
        (state) => state.nerts!.nertsTop === undefined,
      )
      if (caller >= 0) {
        await pages[caller].getByRole('button', { name: 'Call Nerts!' }).click()
        await synced(++revision)
        break
      }
      const choices = states
        .flatMap((state, seat) => {
          const view = state.nerts!
          return view.options.flatMap(({ card, targets }) =>
            targets.map((destination) => {
              const toWork = destination.startsWith('work-')
              const column = view.work.find((pile) => pile[0] === card)
              const receiver = toWork
                ? view.work[Number(destination.slice(5))]
                : []
              const weight = !toWork
                ? card === view.nertsTop
                  ? 12
                  : 10
                : card === view.nertsTop
                  ? 8
                  : column && receiver.length
                    ? 4
                    : 0
              return { seat, card, destination, weight }
            }),
          )
        })
        .filter((choice) => choice.weight > 0)
        .sort((a, b) => b.weight - a.weight)
      if (choices.length) {
        const { seat, card, destination } = choices[0]
        await pages[seat].locator(`button[data-source="${card}"]`).click()
        await pages[seat]
          .locator(`button[data-target="${destination}"]`)
          .click()
        await synced(++revision)
        if (destination.includes('foundation')) foundationPoints[seat]++
        idle = 0
        continue
      }
      if (++idle > 14) {
        const name = rotated ? /^Score blocked hand/ : /^Rotate stock/
        await Promise.all(
          pages.map((page) => page.getByRole('button', { name }).click()),
        )
        await synced((revision += 4))
        if (rotated) break
        rotated = true
        idle = 0
        continue
      }
      const available = states.flatMap((state, seat) =>
        state.nerts!.stockCount || state.nerts!.wasteTop !== undefined
          ? [seat]
          : [],
      )
      await Promise.all(
        available.map((seat) =>
          pages[seat]
            .getByRole('button', { name: /Turn stock|Recycle waste/ })
            .click(),
        ),
      )
      if (available.length) await synced((revision += available.length))
    }
    expect(states[0].phase).toBe('finished')
    expect(
      foundationPoints.reduce((sum, count) => sum + count, 0),
    ).toBeGreaterThan(0)
    const view = states[0].nerts!
    expect(view.result!.scores).toEqual(
      foundationPoints.map(
        (count, seat) => count - 2 * view.players[seat].remaining,
      ),
    )
    await pages[3].getByRole('status').waitFor()
    console.info(
      'Nerts browser result:',
      view.result!.caller === null ? 'blocked hand' : 'Nerts called',
    )
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(++revision)
    expect(states[0].nerts!.round).not.toBe(view.round)
    expect(states[0].nerts!.players).toEqual(
      view.players.map((player) => ({ remaining: 13, total: player.total })),
    )
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('four BS seats challenge a bluff, resolve a final play, and replay', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  let revision = 2
  const lay = async (seat: number, cards: number[]) => {
    const page = pages[seat]
    for (const card of cards)
      await page.locator(`button[data-bs-card="${card}"]`).click()
    await page.getByRole('button', { name: /^Declare / }).click()
    await synced(++revision)
  }
  const pass = async (seats: number[]) => {
    await Promise.all(
      seats.map((seat) =>
        pages[seat].getByRole('button', { name: 'Pass', exact: true }).click(),
      ),
    )
    await synced((revision += seats.length))
  }
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('bs')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(revision)
    expect(new Set(states.flatMap((state) => state.bs!.hand)).size).toBe(52)
    const bluff = states[0].bs!.hand.find((card) => card % 13 !== 12)!
    await lay(0, [bluff])
    expect(states[2].bs!.play).not.toHaveProperty('cards')
    expect(states[2].bs!.pileCount).toBe(1)
    const before = states[2]
    await pages[2].reload()
    await pages[2].getByRole('button', { name: 'Challenge' }).waitFor()
    expect(states[2]).toEqual(before)
    await pages[2].getByRole('button', { name: 'Challenge' }).click()
    await synced(++revision)
    expect(states[2].bs!.reveal).toMatchObject({
      cards: [bluff],
      truthful: false,
      pickup: 0,
    })
    expect(states[0].bs!.hand).toContain(bluff)

    for (let moves = 0; states[0].phase === 'playing'; moves++) {
      expect(moves).toBeLessThan(16)
      const seat = states[0].bs!.turn
      const hand = states[seat].bs!.hand
      await lay(seat, hand.slice(0, 4))
      const others = [0, 1, 2, 3].filter((index) => index !== seat)
      if (hand.length <= 4) {
        await pass(others.slice(0, 2))
        expect(states[0].phase).toBe('playing')
        expect(states[0].bs!.winner).toBeUndefined()
        await pass(others.slice(2))
        await pages[3].getByText(/wins\./).waitFor()
        expect(states[0].bs!.winner).toBe(seat)
      } else await pass(others)
    }
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(++revision)
    expect(states[0].bs!.counts).toEqual([13, 13, 13, 13])
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('four Spymaster seats keep the key private, clear the grid, and replay a kill-card loss', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  let revision = 2
  const clue = async (word: string, count: number) => {
    await host.getByLabel('Clue word').fill(word)
    await host.getByLabel('Number of words').fill(String(count))
    await host.getByRole('button', { name: 'Give clue' }).click()
    await synced(++revision)
  }
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('spymaster')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(revision)
    const key = states[0].spy!.cards
    expect(states[1].spy!.cards).toEqual(key)
    expect(key).toHaveLength(25)
    for (const seat of [2, 3]) {
      expect(states[seat].spy!.cards.map((card) => card.word)).toEqual(
        key.map((card) => card.word),
      )
      expect(
        states[seat].spy!.cards.every((card) => !Object.hasOwn(card, 'kind')),
      ).toBe(true)
    }
    await host.getByLabel('Team 1 color').selectOption('purple')
    await synced(++revision)
    expect(states[3].spy!.colors.yellow).toBe('purple')
    expect(states[0].spy!.cards).toEqual(key)
    await clue('Journey', 9)
    const before = states[2]
    await pages[2].reload()
    await pages[2].getByRole('heading', { name: 'Spymaster' }).waitFor()
    expect(states[2]).toEqual(before)
    for (const [index, card] of key.entries()) {
      if (card.kind !== 'yellow') continue
      await pages[2].locator(`button[data-word="${index}"]`).click()
      await synced(++revision)
    }
    expect(states[3].spy!.cards.map((card) => card.word)).toEqual(
      key.map((card) => card.word),
    )
    expect(states[3].spy!.result).toEqual({
      winner: 'yellow',
      reason: 'targets',
    })
    await pages[3].getByText('Team 1 wins.', { exact: true }).waitFor()
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(++revision)
    expect(
      states[3].spy!.cards.every((card) => !Object.hasOwn(card, 'kind')),
    ).toBe(true)
    expect(states[3].spy!.colors.yellow).toBe('purple')
    await clue('Travel', 1)
    const kill = states[1].spy!.cards.findIndex((card) => card.kind === 'kill')
    await pages[2].locator(`button[data-word="${kill}"]`).click()
    await synced(++revision)
    expect(states[3].spy!.result).toEqual({ winner: 'green', reason: 'kill' })
    await pages[3]
      .getByText('Team 2 wins. Team 1 revealed the kill card.')
      .waitFor()
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('four Euchre seats finish a partnership match, restore the hand, and replay', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  let revision = 2
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('euchre')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(revision)
    expect(new Set(states.flatMap((state) => state.euchre!.hand)).size).toBe(20)
    expect(
      states.every((state) => !Object.hasOwn(state.euchre!, 'hands')),
    ).toBe(true)
    const before = states[2]
    await pages[2].reload()
    await pages[2].getByRole('heading', { name: 'Euchre' }).waitFor()
    expect(states[2]).toEqual(before)

    for (let hand = 0; hand < 19; hand++) {
      const { dealer, turn } = states[0].euchre!
      if (hand === 0) await pages[turn].getByLabel('Go alone').check()
      await pages[turn].getByRole('button', { name: /^Order up / }).click()
      await synced(++revision)
      expect(states[dealer].euchre!.hand).toHaveLength(6)
      await pages[dealer]
        .getByRole('button', { name: /^Discard / })
        .first()
        .click()
      await synced(++revision)
      for (let count = 0; states[0].phase === 'playing'; count++) {
        expect(count).toBeLessThan(20)
        const active = states[0].euchre!.turn
        const card = states[active].euchre!.legal[0]
        await pages[active]
          .locator(`button[data-euchre-card="${card}"]`)
          .click()
        await synced(++revision)
      }
      const view = states[0].euchre!
      expect(view.taken[0] + view.taken[1]).toBe(5)
      if (view.result!.matchWinner !== undefined) {
        await pages[3].getByText(/win the match\./).waitFor()
        await host.getByRole('button', { name: 'Start round' }).click()
        await synced(++revision)
        expect(states[0].euchre!.points).toEqual([0, 0])
        expect(host.url()).toBe(url)
        return
      }
      await host.getByRole('button', { name: 'Start round' }).click()
      await synced(++revision)
      expect(states[0].euchre!.points).toEqual(view.points)
      expect(states[0].euchre!.dealer).toBe((dealer + 1) % 4)
    }
    throw Error('Neither partnership reached ten points.')
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})

test('four Contract Bridge seats bid, reveal dummy, finish a hand, and replay', async () => {
  const { pages, states, synced } = await monitoredTable()
  const host = pages[0]
  let revision = 2
  try {
    await create(host)
    const url = host.url()
    await host.getByLabel('Game', { exact: true }).selectOption('bridge')
    for (let i = 1; i < 4; i++) await join(pages[i], url, 'Player ' + i)
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(revision)
    expect(new Set(states.flatMap((state) => state.bridge!.hand)).size).toBe(52)
    expect(
      states.every((state) => !Object.hasOwn(state.bridge!, 'hands')),
    ).toBe(true)
    await host.getByLabel('Contract bid').selectOption('4')
    await host.getByRole('button', { name: 'Bid', exact: true }).click()
    await synced(++revision)
    for (const seat of [1, 2, 3]) {
      await pages[seat]
        .getByRole('button', { name: 'Pass', exact: true })
        .click()
      await synced(++revision)
    }
    expect(states[0].bridge!.contract).toEqual({
      level: 1,
      strain: 4,
      declarer: 0,
      multiplier: 1,
    })
    expect(states.every((state) => state.bridge!.dummy === undefined)).toBe(
      true,
    )
    const before = states[3]
    await pages[3].reload()
    await pages[3].getByRole('heading', { name: 'Contract Bridge' }).waitFor()
    expect(states[3]).toEqual(before)
    const dummyCards = states[2].bridge!.hand
    for (let play = 0; play < 52; play++) {
      const current = states[0].bridge!
      const seat = current.controller!
      const card = states[seat].bridge!.legal[0]
      await pages[seat].locator(`button[data-bridge-card="${card}"]`).click()
      await synced(++revision)
      if (play === 0) {
        expect(states.every((state) => state.bridge!.dummy?.seat === 2)).toBe(
          true,
        )
        expect(states[3].bridge!.dummy!.hand).toEqual(dummyCards)
        expect(states[0].bridge!.controller).toBe(0)
        expect(states[2].bridge!.legal).toEqual([])
      }
    }
    const view = states[0].bridge!
    expect(view.taken[0] + view.taken[1]).toBe(13)
    expect(view.result?.kind).toBe('played')
    expect(
      view.ledger.totals.reduce((sum, total) => sum + total, 0),
    ).toBeGreaterThan(0)
    await pages[3].getByText(/^Contract (made|down)/).waitFor()
    await host.getByRole('button', { name: 'Start round' }).click()
    await synced(++revision)
    expect(states[0].bridge!.dealer).toBe(1)
    expect(states[0].bridge!.ledger).toEqual(view.ledger)
    for (const seat of [1, 2, 3, 0]) {
      await pages[seat]
        .getByRole('button', { name: 'Pass', exact: true })
        .click()
      await synced(++revision)
    }
    await pages[3].getByText('Passed out. No contract.').waitFor()
    expect(states[0].bridge!.ledger).toEqual(view.ledger)
    expect(host.url()).toBe(url)
  } finally {
    await Promise.all(pages.map((page) => page.close()))
  }
})
