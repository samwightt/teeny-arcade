import React, { useState } from 'react'
import type { SpyAction } from '../../../shared/games/spymaster'

export function ClueForm({ send }: { send: (action: SpyAction) => void }) {
  const [word, setWord] = useState('')
  const [number, setNumber] = useState('1')
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        send({ type: 'spy-clue', word, number: Number(number) })
      }}
    >
      <label>
        Clue word
        <input
          value={word}
          maxLength={24}
          required
          onChange={(event) => setWord(event.currentTarget.value)}
        />
      </label>
      <label>
        Number of words
        <input
          value={number}
          type="number"
          min={1}
          max={9}
          required
          onChange={(event) => setNumber(event.currentTarget.value)}
        />
      </label>
      <button>Give clue</button>
    </form>
  )
}
