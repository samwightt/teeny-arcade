// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NertsRound } from '../src/games/nerts/NertsRound'
import { callNerts, dealNerts, nertsView } from '../worker/games/nerts/hand'

afterEach(cleanup)

test('a player selects their visible card before sending a shared foundation move', () => {
  const game = dealNerts()
  game.players[0].nerts = [12]
  const send = vi.fn()
  render(
    <NertsRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      view={nertsView(game, 0)}
      send={send}
    />,
  )
  const foundation = screen.getByRole('button', { name: 'Start foundation' })
  expect((foundation as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(
    screen.getByRole('button', { name: 'Select Ace of clubs from Nerts pile' }),
  )
  fireEvent.click(foundation)
  expect(send).toHaveBeenCalledWith({
    kind: 'play',
    card: 12,
    destination: 'new-foundation',
  })
})

test('calling Nerts requires an empty pile and the result shows round and match points', () => {
  const game = dealNerts()
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], send }
  const ui = render(<NertsRound {...props} view={nertsView(game, 0)} />)
  expect(screen.queryByRole('button', { name: 'Call Nerts!' })).toBeNull()
  game.players[0].nerts = []
  game.players[0].total = 99
  game.foundations = [[12]]
  ui.rerender(<NertsRound {...props} view={nertsView(game, 0)} />)
  fireEvent.click(screen.getByRole('button', { name: 'Call Nerts!' }))
  expect(send).toHaveBeenCalledWith({ kind: 'call' })
  callNerts(game, 0)
  ui.rerender(<NertsRound {...props} view={nertsView(game, 0)} />)
  expect(screen.getByText('Sam wins the match.')).toBeTruthy()
  expect(screen.getByText('Sam · +1 this hand · 100 total')).toBeTruthy()
})

test('the table shows the number of votes for rotating stock and scoring a block', () => {
  const game = dealNerts()
  game.votes[2] = 'rotate'
  const send = vi.fn()
  render(
    <NertsRound
      names={['Sam', 'Jo', 'Lee', 'Val']}
      view={nertsView(game, 0)}
      send={send}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Rotate stock (1/4)' }))
  expect(send).toHaveBeenCalledWith({ kind: 'vote', vote: 'rotate' })
  fireEvent.click(
    screen.getByRole('button', { name: 'Score blocked hand (0/4)' }),
  )
  expect(send).toHaveBeenCalledWith({ kind: 'vote', vote: 'end' })
})
