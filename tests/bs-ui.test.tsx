// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { BsRound } from '../src/games/bs/BsRound'
import { bsView, dealBs, declare, respond } from '../worker/games/bs/hand'

afterEach(cleanup)

test('the active seat chooses up to four cards for the fixed declaration', () => {
  const game = dealBs()
  game.hands[0] = [0, 1, 2, 3, 4]
  const send = vi.fn()
  render(
    <BsRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      view={bsView(game, 0)}
      send={send}
    />,
  )
  const declare = screen.getByRole('button', { name: 'Declare aces' })
  expect((declare as HTMLButtonElement).disabled).toBe(true)
  for (const rank of [2, 3, 4, 5])
    fireEvent.click(screen.getByRole('button', { name: rank + ' of clubs' }))
  expect(
    (screen.getByRole('button', { name: '6 of clubs' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
  fireEvent.click(declare)
  expect(send).toHaveBeenCalledWith({ type: 'bs-declare', cards: [0, 1, 2, 3] })
})

test('an opponent can challenge a face-down declaration and later see its reveal', () => {
  const game = dealBs()
  game.hands[0] = [0, 1]
  game.hands[1] = [5]
  declare(game, 0, [0])
  const id = game.play!.id
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], send }
  const ui = render(<BsRound {...props} view={bsView(game, 1)} />)
  expect(screen.queryByText('2 of clubs')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Challenge' }))
  expect(send).toHaveBeenCalledWith({
    type: 'bs-respond',
    id,
    choice: 'challenge',
  })
  respond(game, 1, id, 'challenge')
  ui.rerender(<BsRound {...props} view={bsView(game, 1)} />)
  expect(screen.getByText('Sam bluffed and picks up the pile.')).toBeTruthy()
  expect(screen.getByText('2 of clubs')).toBeTruthy()
})
