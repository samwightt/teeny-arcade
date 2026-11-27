// @vitest-environment jsdom
import React from 'react'
import { test, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Lobby } from '../src/Lobby'
test('host chooses Go Fish then starts when two seats are ready', () => {
  const send = vi.fn()
  const ui = render(<Lobby host count={1} selected={false} send={send} />)
  const select = screen.getByLabelText('Game')
  fireEvent.change(select, { target: { value: 'fish' } })
  expect(send).toHaveBeenCalledWith('select')
  expect((screen.getByText('Start round') as HTMLButtonElement).disabled).toBe(
    true,
  )
  ui.rerender(<Lobby host count={2} selected send={send} />)
  fireEvent.click(screen.getByText('Start round'))
  expect(send).toHaveBeenCalledWith('start')
  ui.rerender(<Lobby host={false} count={2} selected send={send} />)
  expect(screen.queryByText('Start round')).toBeNull()
})
