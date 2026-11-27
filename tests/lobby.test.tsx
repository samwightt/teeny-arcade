// @vitest-environment jsdom
import React from 'react'
import { test, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { Lobby } from '../src/features/room/Lobby'
afterEach(cleanup)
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

test('four-in-a-row asks for exactly two seats', () => {
  const send = vi.fn()
  const ui = render(<Lobby host count={1} gameId="four" send={send} />)
  fireEvent.change(screen.getByLabelText('Game'), { target: { value: 'four' } })
  expect(send).toHaveBeenCalledWith({ type: 'select', gameId: 'four' })
  expect(screen.getByText('1 of 2 seats filled')).toBeTruthy()
  expect((screen.getByText('Start round') as HTMLButtonElement).disabled).toBe(
    true,
  )
  ui.rerender(<Lobby host count={2} gameId="four" send={send} />)
  expect((screen.getByText('Start round') as HTMLButtonElement).disabled).toBe(
    false,
  )
  ui.rerender(<Lobby host count={3} gameId="four" send={send} />)
  expect((screen.getByText('Start round') as HTMLButtonElement).disabled).toBe(
    true,
  )
})

test('Hearts displays four seats to guests and starts with a full table', () => {
  const send = vi.fn()
  const ui = render(
    <Lobby host={false} count={3} gameId="hearts" send={send} />,
  )
  expect(screen.getByText('3 of 4 seats filled')).toBeTruthy()
  ui.rerender(<Lobby host count={3} gameId="hearts" send={send} />)
  expect((screen.getByText('Start round') as HTMLButtonElement).disabled).toBe(
    true,
  )
  ui.rerender(<Lobby host count={4} gameId="hearts" send={send} />)
  fireEvent.click(screen.getByText('Start round'))
  expect(send).toHaveBeenCalledWith({ type: 'start' })
})

test('the host can select Spades and needs four seats', () => {
  const send = vi.fn()
  const ui = render(<Lobby host count={2} gameId={null} send={send} />)
  fireEvent.change(screen.getByLabelText('Game'), {
    target: { value: 'spades' },
  })
  expect(send).toHaveBeenCalledWith({ type: 'select', gameId: 'spades' })
  ui.rerender(<Lobby host count={2} gameId="spades" send={send} />)
  expect(screen.getByText('2 of 4 seats filled')).toBeTruthy()
  expect((screen.getByText('Start round') as HTMLButtonElement).disabled).toBe(
    true,
  )
})

test('larger tables see why Four in a Row is unavailable', () => {
  render(<Lobby host count={3} gameId="fish" send={vi.fn()} />)
  const option = screen.getByRole('option', {
    name: 'Four in a Row · 2 players',
  })
  expect((option as HTMLOptionElement).disabled).toBe(true)
})
