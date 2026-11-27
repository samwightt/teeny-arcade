// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { BridgeRound } from '../src/games/bridge/BridgeRound'
import {
  bridgeView,
  dealBridge,
  makeCall,
  playBridge,
} from '../worker/games/bridge/hand'

afterEach(cleanup)

test('only the current bidder can send a higher contract or pass', () => {
  const game = dealBridge()
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], send }
  const uiView = render(<BridgeRound {...props} view={bridgeView(game, 1)} />)
  expect(screen.queryByLabelText('Contract bid')).toBeNull()
  uiView.rerender(<BridgeRound {...props} view={bridgeView(game, 0)} />)
  fireEvent.change(screen.getByLabelText('Contract bid'), {
    target: { value: '4' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Bid' }))
  expect(send).toHaveBeenCalledWith({
    kind: 'call',
    call: { kind: 'bid', level: 1, strain: 4 },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Pass' }))
  expect(send).toHaveBeenLastCalledWith({
    kind: 'call',
    call: { kind: 'pass' },
  })
})

test('declarer gets the dummy controls after the opening lead', () => {
  const game = dealBridge()
  game.hands = [[3], [0], [1, 13], [2]]
  makeCall(game, 0, { kind: 'bid', level: 1, strain: 4 })
  for (const seat of [1, 2, 3]) makeCall(game, seat, { kind: 'pass' })
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], send }
  const ui = render(<BridgeRound {...props} view={bridgeView(game, 0)} />)
  expect(screen.queryByRole('group', { name: 'Lee’s dummy hand' })).toBeNull()
  playBridge(game, 1, 0)
  ui.rerender(<BridgeRound {...props} view={bridgeView(game, 0)} />)
  expect(screen.getByRole('group', { name: 'Lee’s dummy hand' })).toBeTruthy()
  expect(
    (screen.getByRole('button', { name: '2 of diamonds' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: '3 of clubs' }))
  expect(send).toHaveBeenCalledWith({ kind: 'play', card: 1 })
})

test('the table displays a settled contract and the rubber ledger', () => {
  const game = dealBridge()
  game.contract = { declarer: 0, level: 4, strain: 2, multiplier: 1 }
  game.taken = [10, 3]
  game.ledger = { below: [0, 0], games: [1, 0], totals: [120, 0] }
  game.result = {
    kind: 'played',
    team: 0,
    below: 120,
    above: 0,
    difference: 0,
    gameWon: 0,
    rubberBonus: 0,
    winners: [],
  }
  render(
    <BridgeRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      view={bridgeView(game, 1)}
      send={vi.fn()}
    />,
  )
  expect(screen.getByRole('status').textContent).toBe('Contract made.')
  expect(
    screen.getByText('Sam & Lee · 120 below the line · 0 above the line'),
  ).toBeTruthy()
  expect(
    screen.getByText(
      'Sam & Lee · 10 tricks · 0 below the line · 1 game · 120 total · Vulnerable',
    ),
  ).toBeTruthy()
})
