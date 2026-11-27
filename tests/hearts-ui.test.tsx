// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import { HeartsRound } from '../src/games/hearts/HeartsRound'

test('choose exactly three cards to pass, then play only legal cards', () => {
  const pass = vi.fn()
  const play = vi.fn()
  const view = {
    passing: true,
    passed: [false, false, false, false],
    hand: [0, 1, 2, 3],
    legal: [],
    trick: [],
    lastTrick: [],
    scores: [0, 0, 0, 0],
  }
  const props = {
    names: ['Sam', 'Jo', 'Lee', 'Val'],
    seat: 0,
    turn: 0,
    finished: false,
    pass,
    play,
  }
  const ui = render(<HeartsRound {...props} view={view} />)
  const card = (rank: number) =>
    screen.getByRole('button', { name: rank + ' of clubs' })
  const submit = screen.getByRole('button', { name: 'Pass cards left' })
  expect((submit as HTMLButtonElement).disabled).toBe(true)
  for (const rank of [2, 3, 4]) fireEvent.click(card(rank))
  fireEvent.click(submit)
  expect(pass).toHaveBeenCalledWith([0, 1, 2])
  ui.rerender(
    <HeartsRound {...props} view={{ ...view, passing: false, legal: [0] }} />,
  )
  expect((card(3) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(card(2))
  expect(play).toHaveBeenCalledWith(0)
})
