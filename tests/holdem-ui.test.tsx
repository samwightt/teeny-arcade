// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { HoldemRound } from '../src/games/holdem/HoldemRound'
import { act, dealHoldem, holdemView } from '../worker/games/holdem/hand'

afterEach(cleanup)

test('only the active seat sees legal call and raise controls', () => {
  const game = dealHoldem([100, 100, 100, 100])
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], send }
  const view = render(<HoldemRound {...props} view={holdemView(game, 0)} />)
  expect(screen.queryByRole('button', { name: 'Call 2' })).toBeNull()
  view.rerender(<HoldemRound {...props} view={holdemView(game, 3)} />)
  fireEvent.change(screen.getByLabelText('Total bet this street'), {
    target: { value: '8' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Raise' }))
  expect(send).toHaveBeenCalledWith({ kind: 'raise', to: 8 })
  fireEvent.click(screen.getByRole('button', { name: 'Call 2' }))
  expect(send).toHaveBeenLastCalledWith({ kind: 'call' })
})

test('showdown lists each pot and reveals live cards without exposing folded hands', () => {
  const game = dealHoldem([100, 100, 100, 100])
  act(game, 3, { kind: 'fold' })
  for (let step = 0; !game.result && step < 20; step++)
    act(game, game.turn, { kind: 'call' })
  render(
    <HoldemRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      send={vi.fn()}
      view={holdemView(game, 0)}
    />,
  )
  expect(screen.getByRole('heading', { name: 'Showdown' })).toBeTruthy()
  expect(screen.getByText(/Main pot · 6 chips/)).toBeTruthy()
  expect(
    screen.getByRole('group', { name: 'Jo’s revealed cards' }),
  ).toBeTruthy()
  expect(
    screen.queryByRole('group', { name: 'Val’s revealed cards' }),
  ).toBeNull()
})
