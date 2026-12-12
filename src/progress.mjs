import { COMPUTER_DIFFICULTIES } from './computer.mjs'
import { MAX_OPPONENTS } from './match.mjs'

export const TREND_WINDOW = 20
export const themeRewards = Object.freeze({
  garden: { metric: 'completed', goal: 1 },
  tropics: { metric: 'wins', goal: 1 },
  beach: { metric: 'completed', goal: 3 },
  'orange-grove': { metric: 'wins', goal: 3 },
  copper: { metric: 'wins', goal: 5 },
  'starry-sky': { metric: 'wins', goal: 10 },
})

export function hasFinalScores(result) {
  const { completedAt, totals } = result ?? {}
  // Saved games with four computer opponents can still be completed.
  return Number.isSafeInteger(completedAt) && completedAt > 0
    && Array.isArray(totals) && totals.length >= 2 && totals.length <= MAX_OPPONENTS + 2
    && totals.every(score => Number.isSafeInteger(score) && score >= 0)
}

export function themeRewardProgress(results) {
  let completed = 0
  let wins = 0
  for (const result of Object.values(results)) {
    const outcome = typeof result === 'string' ? result : result?.outcome
    if (outcome === 'wins') wins++
    // Only a loss with a final score can be distinguished from an abandoned game.
    if (outcome === 'wins' || outcome === 'ties' || (outcome === 'losses' && hasFinalScores(result))) completed++
  }
  return { completed, wins }
}

export function earnedThemes({ completed, wins }, unlockedThemes) {
  const counts = { completed, wins }
  const saved = new Set(unlockedThemes)
  return Object.entries(themeRewards).filter(([id, { metric, goal }]) =>
    saved.has(id) || counts[metric] >= goal).map(([id]) => id)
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
