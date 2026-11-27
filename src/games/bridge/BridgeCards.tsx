import React from 'react'
import { cardLabel, cardText } from '../card-label'

type Props = {
  label: string
  cards: number[]
  legal: number[]
  play: (card: number) => void
}

export function BridgeCards({ label, cards, legal, play }: Props) {
  return (
    <div role="group" aria-label={label}>
      <h3>{label}</h3>
      <div className="actions">
        {cards.map((card) => (
          <button
            key={card}
            data-bridge-card={card}
            disabled={!legal.includes(card)}
            aria-label={cardLabel(card)}
            onClick={() => play(card)}
          >
            {cardText(card)}
          </button>
        ))}
      </div>
    </div>
  )
}
