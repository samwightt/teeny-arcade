import type {
  BridgeAward,
  BridgeContract,
  RubberLedger,
} from '../../../shared/games/bridge'

export function scoreContract(
  contract: BridgeContract,
  tricks: number,
  vulnerable: boolean,
) {
  const { declarer, level, strain, multiplier } = contract
  const team = declarer % 2
  const difference = tricks - (6 + level)
  if (difference < 0)
    return {
      team: 1 - team,
      below: 0,
      above: undertricks(-difference, vulnerable, multiplier),
      difference,
    }
  const trickValue = strain < 2 ? 20 : 30
  const below = (level * trickValue + (strain === 4 ? 10 : 0)) * multiplier
  const overtrick =
    multiplier === 1 ? trickValue : (vulnerable ? 200 : 100) * (multiplier / 2)
  const premium = multiplier === 1 ? 0 : multiplier * 25
  const slam = level >= 6 ? (vulnerable ? 750 : 500) * (level === 7 ? 2 : 1) : 0
  return {
    team,
    below,
    above: difference * overtrick + premium + slam,
    difference,
  }
}

function undertricks(
  count: number,
  vulnerable: boolean,
  multiplier: 1 | 2 | 4,
) {
  if (multiplier === 1) return count * (vulnerable ? 100 : 50)
  const doubled = vulnerable
    ? 200 + (count - 1) * 300
    : 100 + Math.min(count - 1, 2) * 200 + Math.max(0, count - 3) * 300
  return doubled * (multiplier / 2)
}

export function recordScore(ledger: RubberLedger, award: BridgeAward) {
  const { team, below, above } = award
  ledger.below[team] += below
  ledger.totals[team] += below + above
  if (ledger.below[team] < 100) return { rubberBonus: 0, winners: [] }
  ledger.below.fill(0)
  ledger.games[team]++
  if (ledger.games[team] < 2)
    return { gameWon: team, rubberBonus: 0, winners: [] }

  const rubberBonus = ledger.games[1 - team] ? 500 : 700
  ledger.totals[team] += rubberBonus
  const best = Math.max(...ledger.totals)
  const winners = ledger.totals.flatMap((total, i) =>
    total === best ? [i] : [],
  )
  return { gameWon: team, rubberBonus, winners }
}
