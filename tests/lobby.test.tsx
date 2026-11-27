// @vitest-environment jsdom
import React from 'react'
import { test, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Lobby } from '../src/features/room/Lobby'
test('host chooses Go Fish then starts when two seats are ready', () => {
  const send = vi.fn()
  const ui = render(<Lobby host count={1} gameId={null} send={send} />)
  const select = screen.getByLabelText('Game')
  fireEvent.change(select, { target: { value: 'fish' } })
  expect(send).toHaveBeenCalledWith({ type: 'select', gameId: 'fish' })
  expect((screen.getByText('Start round') as HTMLButtonElement).disabled).toBe(
    true,
  )
  ui.rerender(<Lobby host count={2} gameId="fish" send={send} />)
  fireEvent.click(screen.getByText('Start round'))
  expect(send).toHaveBeenCalledWith({ type: 'start' })
  ui.rerender(<Lobby host={false} count={2} gameId="fish" send={send} />)
  expect(screen.queryByText('Start round')).toBeNull()
})
