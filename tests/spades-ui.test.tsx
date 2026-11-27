// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import { SpadesRound } from '../src/games/spades/SpadesRound'

test('players see their teams, can bid on turn, and see final team scores', () => {
  const bid = vi.fn()
  const play = vi.fn()
  const view = {
    bids: [null, null, null, null],
    taken: [0, 0, 0, 0],
    hand: [0, 1],
    legal: [],
    trick: [],
    lastTrick: [],
  }
  const props = {
    names: ['Sam', 'Jo', 'Lee', 'Val'],
    seat: 2,
    turn: 0,
    bid,
    play,
  }
  const ui = render(<SpadesRound {...props} view={view} />)
  expect(screen.getByText('Sam & Lee')).toBeTruthy()
  const submit = screen.getByRole('button', { name: 'Submit bid' })
  expect((submit as HTMLButtonElement).disabled).toBe(true)
  ui.rerender(<SpadesRound {...props} turn={2} view={view} />)
  fireEvent.change(screen.getByLabelText('Tricks to bid'), {
    target: { value: '4' },
  })
  fireEvent.click(submit)
  expect(bid).toHaveBeenCalledWith(4)
  ui.rerender(
    <SpadesRound
      {...props}
      view={{ ...view, bids: [2, 2, 4, 2], scores: [61, 46] }}
    />,
  )
  expect(screen.getByText('Sam & Lee win.')).toBeTruthy()
  expect(screen.getByText('61 points')).toBeTruthy()
})
