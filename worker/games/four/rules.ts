export type FourGame = {
  board: (number | null)[][]
  turn: number
  result?: { winner: number | null }
}

export function newBoard(): FourGame {
  return {
    board: Array.from({ length: 6 }, () => Array<null>(7).fill(null)),
    turn: 0,
  }
}

export function drop(game: FourGame, seat: number, column: number) {
  if (game.result) throw Error('The round is over.')
  if (seat !== game.turn) throw Error('Wait for your turn.')
  if (!Number.isInteger(column) || column < 0 || column >= 7)
    throw Error('Choose a column on the board.')
  let row = game.board.length - 1
  while (row >= 0 && game.board[row][column] !== null) row--
  if (row < 0) throw Error('That column is full.')
  game.board[row][column] = seat
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]
  if (
    directions.some(
      ([dy, dx]) =>
        1 +
          run(game.board, row, column, dy, dx, seat) +
          run(game.board, row, column, -dy, -dx, seat) >=
        4,
    )
  )
    game.result = { winner: seat }
  else if (game.board[0].every((cell) => cell !== null))
    game.result = { winner: null }
  else game.turn = 1 - seat
}

function run(
  board: FourGame['board'],
  row: number,
  column: number,
  dy: number,
  dx: number,
  seat: number,
) {
  let length = 0
  while (board[row + dy]?.[column + dx] === seat) {
    row += dy
    column += dx
    length++
  }
  return length
}
