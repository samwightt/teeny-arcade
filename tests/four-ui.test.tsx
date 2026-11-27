// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { newBoard } from '../worker/games/four/rules'

import { FourRound } from '../src/games/four/FourRound'

test('only the active seat can drop and everyone sees the winner', () => {
  const drop = vi.fn()
  const props = { board: newBoard().board, turn: 0, names: ['Sam', 'Jo'], drop }
  const ui = render(<FourRound {...props} seat={1} />)
  const column = () => screen.getByRole('button', { name: 'Drop in column 4' })
  expect((column() as HTMLButtonElement).disabled).toBe(true)
  ui.rerender(<FourRound {...props} seat={0} />)
  fireEvent.click(column())
  expect(drop).toHaveBeenCalledWith(3)
  ui.rerender(<FourRound {...props} seat={0} result={{ winner: 1 }} />)
  expect(screen.getByText('Jo wins.')).toBeTruthy()
  expect((column() as HTMLButtonElement).disabled).toBe(true)
})
