import React from 'react'

type Props = {
  board: (number | null)[][]
  turn: number
  result?: { winner: number | null }
  names: string[]
  seat: number
  drop: (column: number) => void
}

export function FourRound({ board, turn, result, names, seat, drop }: Props) {
  const message = result
    ? result.winner === null
      ? 'The board is full. Draw.'
      : names[result.winner] + ' wins.'
    : turn === seat
      ? 'Your turn.'
      : names[turn] + '’s turn.'

  return (
    <section>
      <h2>Four in a Row</h2>
      <p role="status">{message}</p>
      <div className="four-board">
        {board[0].map((cell, column) => (
          <button
            key={column}
            aria-label={'Drop in column ' + (column + 1)}
            disabled={Boolean(result) || turn !== seat || cell !== null}
            onClick={() => drop(column)}
          >
            {column + 1}
          </button>
        ))}
        {board.flat().map((cell, index) => (
          <span
            key={index}
            className="four-cell"
            data-seat={cell ?? undefined}
            aria-label={cell === null ? 'Empty' : names[cell]}
          >
            {cell === null ? '' : cell === 0 ? '●' : '◆'}
          </span>
        ))}
      </div>
    </section>
  )
}
