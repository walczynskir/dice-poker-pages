import { COMPUTER_DIFFICULTIES } from './computer.mjs'
import { MAX_OPPONENTS } from './match.mjs'

export const TREND_WINDOW = 20

export function hasFinalScores(result) {
  const { completedAt, totals } = result ?? {}
  // Saved games with four computer opponents can still be completed.
  return Number.isSafeInteger(completedAt) && completedAt > 0
    && Array.isArray(totals) && totals.length >= 2 && totals.length <= MAX_OPPONENTS + 2
    && totals.every(score => Number.isSafeInteger(score) && score >= 0)
}

function shareBeaten([human, ...opponents]) {
  let beaten = 0
  for (const opponent of opponents) {
    if (human > opponent) beaten++
    else if (human === opponent) beaten += .5
  }
  return beaten / opponents.length
}

export function opponentTrends(results) {
  const completed = Object.entries(results)
    .filter(([, result]) => COMPUTER_DIFFICULTIES.includes(result?.difficulty) && hasFinalScores(result))
    .sort(([idA, a], [idB, b]) => a.completedAt - b.completedAt || idA.localeCompare(idB))

  return COMPUTER_DIFFICULTIES.map(difficulty => {
    const shares = completed.filter(([, result]) => result.difficulty === difficulty)
      .map(([, result]) => shareBeaten(result.totals))
    const sampleSize = Math.min(shares.length, TREND_WINDOW)
    const averages = shares.slice(-TREND_WINDOW).map((_, index) => {
      const end = shares.length - sampleSize + index + 1
      const window = shares.slice(Math.max(0, end - TREND_WINDOW), end)
      return window.reduce((sum, share) => sum + share, 0) / window.length
    })
    return { difficulty, sampleSize, averages }
  })
}
