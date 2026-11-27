// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { dealMahjong, mahjongView } from '../worker/games/mahjong/hand'

afterEach(cleanup)
import { MahjongRound } from '../src/games/mahjong/MahjongRound'
import { discard } from '../worker/games/mahjong/hand'

test('the current seat can discard a tile from its own rack', () => {
  const game = dealMahjong()
  game.hands[0] = [0]
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], seat: 0, send }
  render(<MahjongRound {...props} view={mahjongView(game, 0)} />)
  fireEvent.click(screen.getByRole('button', { name: 'Discard 1 circles' }))
  expect(send).toHaveBeenCalledWith({ type: 'mahjong-discard', tile: 0 })
})

test('an eligible seat can answer a claim offer without discarding from its rack', () => {
  const game = dealMahjong()
  game.hands = [[2], [0, 1, 20], [], []]
  discard(game, 0, 2)
  const send = vi.fn()
  render(
    <MahjongRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      seat={1}
      send={send}
      view={mahjongView(game, 1)}
    />,
  )
  expect(
    (
      screen.getByRole('button', {
        name: 'Discard 1 circles',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true)
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Chow 1 circles, 2 circles, 3 circles',
    }),
  )
  expect(send).toHaveBeenCalledWith({
    type: 'mahjong-claim',
    offer: game.offer!.id,
    choice: 'chow-0',
  })
  fireEvent.click(screen.getByRole('button', { name: 'Pass' }))
  expect(send).toHaveBeenLastCalledWith({
    type: 'mahjong-claim',
    offer: game.offer!.id,
    choice: 'pass',
  })
})

test('the rack offers a self-draw win or a legal kong on a draw', () => {
  const game = dealMahjong()
  game.hands[0] = [0, 0, 0, 0, 1, 2, 5, 6, 7, 11, 12, 13, 29, 29]
  const send = vi.fn()
  render(
    <MahjongRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      seat={0}
      send={send}
      view={mahjongView(game, 0)}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Declare win' }))
  expect(send).toHaveBeenCalledWith({ type: 'mahjong-win' })
  fireEvent.click(
    screen.getByRole('button', { name: 'Declare kong of 1 circles' }),
  )
  expect(send).toHaveBeenCalledWith({ type: 'mahjong-kong', tile: 0 })
})

test('the public table shows exposed sets and reveals only the winning rack at settlement', () => {
  const game = dealMahjong()
  game.hands[0] = [1]
  game.discards[0] = [4]
  game.melds[2] = [{ kind: 'pung', tiles: [31, 31, 31], from: 1 }]
  game.result = {
    kind: 'win',
    winner: 2,
    from: 1,
    method: 'discard',
    hand: [32, 32],
    score: { fan: 0, patterns: [] },
    payments: [0, -4, 4, 0],
  }
  render(
    <MahjongRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      seat={0}
      send={vi.fn()}
      view={mahjongView(game, 0)}
    />,
  )
  expect(screen.getByRole('status').textContent).toBe(
    'Lee wins on Jo’s discard · 0 fan',
  )
  expect(
    screen.getByRole('region', { name: 'Lee’s winning tiles' }),
  ).toBeTruthy()
  expect(
    screen.getByRole('heading', { name: /Lee · West · 4 points/ }),
  ).toBeTruthy()
  expect(screen.getByRole('img', { name: '5 circles' })).toBeTruthy()
  expect(
    screen.getAllByRole('img', { name: 'Red dragon' }).length,
  ).toBeGreaterThanOrEqual(3)
})
