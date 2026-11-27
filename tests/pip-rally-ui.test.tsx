// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { PipRound } from '../src/games/pip-rally/PipRound'

afterEach(cleanup)

test('only the current seat can select held dice and request a reroll', () => {
  const roll = vi.fn()
  const view = {
    dice: [1, 2, 3, 4, 5],
    rolls: 1,
    cards: Array.from({ length: 2 }, () => ({
      scores: {},
      upper: 0,
      upperBonus: 0,
      repeatBonus: 0,
      total: 0,
    })),
    previews: {},
  }
  const props = {
    names: ['Sam', 'Jo'],
    turn: 0,
    view,
    roll,
    score: vi.fn(),
    finished: false,
  }
  const screenView = render(<PipRound {...props} seat={1} />)
  const die = () => screen.getByRole('button', { name: 'Die 2, showing 2' })
  const reroll = () => screen.getByRole('button', { name: 'Roll unheld dice' })
  expect((die() as HTMLButtonElement).disabled).toBe(true)
  expect((reroll() as HTMLButtonElement).disabled).toBe(true)
  screenView.rerender(<PipRound {...props} seat={0} />)
  fireEvent.click(die())
  expect(die().getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(reroll())
  expect(roll).toHaveBeenCalledWith([1])
})

test('the scorecard shows previews, locks occupied categories, and reports the winning total', () => {
  const score = vi.fn()
  const view = {
    dice: [1, 2, 3, 4, 5],
    rolls: 1,
    cards: [
      {
        scores: { ones: 0 },
        upper: 0,
        upperBonus: 0,
        repeatBonus: 0,
        total: 0,
      },
      {
        scores: { sixes: 18 },
        upper: 18,
        upperBonus: 0,
        repeatBonus: 0,
        total: 18,
      },
    ],
    previews: { ones: 1, twos: 2 },
  }
  const props = {
    names: ['Sam', 'Jo'],
    turn: 0,
    view,
    score,
    roll: vi.fn(),
    seat: 0,
  }
  const ui = render(<PipRound {...props} finished={false} />)
  expect(screen.queryByRole('button', { name: /Score Ones/ })).toBeNull()
  fireEvent.click(
    screen.getByRole('button', { name: 'Score Twos for 2 points' }),
  )
  expect(score).toHaveBeenCalledWith('twos')
  ui.rerender(<PipRound {...props} finished />)
  expect(screen.getByText('Jo wins with 18 points.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Score Twos/ })).toBeNull()
})
