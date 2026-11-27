// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { EuchreRound } from '../src/games/euchre/EuchreRound'
import {
  chooseTrump,
  dealEuchre,
  discardDealer,
  euchreView,
  playCard,
} from '../worker/games/euchre/hand'

afterEach(cleanup)

test('the bidder can choose the turn-up suit and go alone', () => {
  const game = dealEuchre()
  game.up = 35
  const send = vi.fn()
  render(
    <EuchreRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      view={euchreView(game, 1)}
      send={send}
    />,
  )
  fireEvent.click(screen.getByRole('checkbox', { name: 'Go alone' }))
  fireEvent.click(screen.getByRole('button', { name: 'Order up hearts' }))
  expect(send).toHaveBeenCalledWith({ kind: 'trump', suit: 2, alone: true })
})

test('the dealer alone can discard and the active player can use a legal card', () => {
  const game = dealEuchre()
  game.up = 27
  game.hands = [[36, 12], [34], [22, 24], [35]]
  chooseTrump(game, 1, 2, false)
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], send }
  const ui = render(<EuchreRound {...props} view={euchreView(game, 0)} />)
  fireEvent.click(screen.getByRole('button', { name: 'Discard 3 of hearts' }))
  expect(send).toHaveBeenCalledWith({ kind: 'discard', card: 27 })
  discardDealer(game, 0, 27)
  playCard(game, 1, 34)
  ui.rerender(<EuchreRound {...props} view={euchreView(game, 2)} />)
  expect(
    (
      screen.getByRole('button', {
        name: 'King of diamonds',
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Jack of diamonds' }))
  expect(send).toHaveBeenLastCalledWith({ kind: 'play', card: 22 })
})

test('both partnerships see hand points and the match winner', () => {
  const game = dealEuchre()
  game.phase = 'finished'
  game.taken = [5, 0]
  game.points = [10, 4]
  game.result = { team: 0, points: 2, matchWinner: 0 }
  render(
    <EuchreRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      view={euchreView(game, 1)}
      send={vi.fn()}
    />,
  )
  expect(screen.getByRole('status').textContent).toBe(
    'Sam & Lee win the match.',
  )
  expect(screen.getByText('Sam & Lee · 10 points · 5 tricks')).toBeTruthy()
  expect(screen.getByText('Sam & Lee earned 2 points this hand.')).toBeTruthy()
})
