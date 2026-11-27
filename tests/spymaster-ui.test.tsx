// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SpyRound } from '../src/games/spymaster/SpyRound'
import {
  dealSpymaster,
  giveClue,
  guess,
  setColor,
  spyView,
} from '../worker/games/spymaster/rules'

afterEach(cleanup)

test('lead and guesser controls match their own view of the grid', () => {
  const game = dealSpymaster()
  const draw = game.cards.findIndex((card) => card.kind === 'green')
  const word = game.cards[draw].word
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], send }
  const uiView = render(<SpyRound {...props} view={spyView(game, 0)} />)
  expect(screen.getByText(word).closest('button')?.textContent).toContain(
    'Team 2',
  )
  fireEvent.change(screen.getByLabelText('Clue word'), {
    target: { value: 'Journey' },
  })
  fireEvent.change(screen.getByLabelText('Number of words'), {
    target: { value: '3' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Give clue' }))
  expect(send).toHaveBeenCalledWith({
    type: 'spy-clue',
    word: 'Journey',
    number: 3,
  })
  giveClue(game, 0, 'Journey', 3)
  uiView.rerender(<SpyRound {...props} view={spyView(game, 2)} />)
  expect(screen.queryByLabelText('Clue word')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: word, exact: true }))
  expect(send).toHaveBeenLastCalledWith({ type: 'spy-guess', index: draw })
})

test('the host can customize a labeled team and a kill card announces the winner', () => {
  const game = dealSpymaster()
  const send = vi.fn()
  const props = { names: ['Sam', 'Jo', 'Lee', 'Val'], send }
  const ui = render(<SpyRound {...props} view={spyView(game, 0)} />)
  fireEvent.change(screen.getByLabelText('Team 1 color'), {
    target: { value: 'purple' },
  })
  expect(send).toHaveBeenCalledWith({
    type: 'spy-color',
    team: 'yellow',
    color: 'purple',
  })
  setColor(game, 0, 'yellow', 'purple')
  giveClue(game, 0, 'Journey', 1)
  guess(
    game,
    2,
    game.cards.findIndex((card) => card.kind === 'kill'),
  )
  ui.rerender(<SpyRound {...props} view={spyView(game, 3)} />)
  expect(screen.queryByLabelText('Team 1 color')).toBeNull()
  expect(screen.getByText('Team 1 (purple) · Sam and Lee')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe(
    'Team 2 wins. Team 1 revealed the kill card.',
  )
})
