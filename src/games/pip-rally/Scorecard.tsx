import React from 'react'
import {
  categoryLabels,
  type Category,
  type PipView,
} from '../../../shared/games/pip-rally'

const categories = Object.keys(categoryLabels) as Category[]

type Props = {
  view: PipView
  names: string[]
  seat: number
  canScore: boolean
  score: (category: Category) => void
}

export function Scorecard({ view, names, seat, canScore, score }: Props) {
  return (
    <div
      className="pip-scores"
      role="region"
      aria-label="Pip Rally scores"
      tabIndex={0}
    >
      <table>
        <caption>Scorecards</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            {names.map((name, i) => (
              <th key={i} scope="col">
                {name}
                {seat === i ? ' (you)' : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => (
            <tr key={category}>
              <th scope="row">{categoryLabels[category]}</th>
              {view.cards.map(({ scores }, i) => {
                const points = view.previews[category]
                const open = scores[category] === undefined
                return (
                  <td key={i}>
                    {canScore && i === seat && open && points !== undefined ? (
                      <button
                        aria-label={`Score ${categoryLabels[category]} for ${points} points`}
                        onClick={() => score(category)}
                      >
                        Score {points}
                      </button>
                    ) : (
                      (scores[category] ?? '—')
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Face subtotal (63 for bonus)</th>
            {view.cards.map((card, i) => (
              <td key={i}>{card.upper}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Face bonus</th>
            {view.cards.map((card, i) => (
              <td key={i}>{card.upperBonus}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Repeat bonus</th>
            {view.cards.map((card, i) => (
              <td key={i}>{card.repeatBonus}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Total</th>
            {view.cards.map((card, i) => (
              <td key={i}>{card.total}</td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
