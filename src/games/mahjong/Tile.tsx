import React from 'react'
import { winds } from '../../../shared/games/mahjong'

const suits = ['circles', 'bamboo', 'characters']
const dragons = ['Red dragon', 'Green dragon', 'White dragon']
const marks = ['●', '║', '萬']
const honors = ['東', '南', '西', '北', '中', '發', '白']

export function tileLabel(tile: number) {
  if (tile < 27) return (tile % 9) + 1 + ' ' + suits[Math.floor(tile / 9)]
  return tile < 31 ? winds[tile - 27] + ' wind' : dragons[tile - 31]
}

export function Tile({ tile }: { tile: number }) {
  const suit = Math.floor(tile / 9)
  return (
    <span
      className="mahjong-tile"
      data-family={suit}
      role="img"
      aria-label={tileLabel(tile)}
    >
      {tile < 27 ? (
        <>
          <b>{(tile % 9) + 1}</b>
          <span>{marks[suit]}</span>
        </>
      ) : (
        honors[tile - 27]
      )}
    </span>
  )
}
