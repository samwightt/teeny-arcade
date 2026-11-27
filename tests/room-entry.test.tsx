// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RouterProvider } from '@tanstack/react-router'
import { router } from '../src/app/router'

test('the home page introduces the shared arcade lobby', async () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  try {
    render(<RouterProvider router={router} />)
    expect(
      await screen.findByText('Create a room, choose a game, and invite your friends.'),
    ).toBeTruthy()
  } finally {
    scroll.mockRestore()
  }
})
