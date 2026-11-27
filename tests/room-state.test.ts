import { expect, test } from 'vitest'
import { readRoomState } from '../worker/room-state'

test('a saved selection from before game IDs still selects Go Fish', () => {
  const saved = {
    members: [{ name: 'Sam', key: 'seat-key' }],
    selected: true,
    revision: 3,
  }
  expect(readRoomState(JSON.stringify(saved))).toEqual({
    members: saved.members,
    gameId: 'fish',
    revision: 3,
  })
})
