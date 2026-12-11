const FACES = [1, 2, 3, 4, 5, 6]
const MAJOR_FACES = [...FACES].reverse()

export const MAX_SCORES = Object.freeze({
  onePair: 12, twoPairs: 22, threeOfAKind: 18, smallStraight: 15,
  largeStraight: 20, fullHouse: 28, fourOfAKind: 24, fiveOfAKind: 30, chance: 30,
})

export const CATEGORIES = Object.freeze(Object.keys(MAX_SCORES))

// Fewest to most scoring outcomes in one roll of five dice.
export const CATEGORIES_BY_RARITY = Object.freeze([
  'fiveOfAKind', 'smallStraight', 'largeStraight', 'fourOfAKind', 'fullHouse',
  'threeOfAKind', 'twoPairs', 'onePair', 'chance',
])

const repeated = count => MAJOR_FACES.map(face => Array(count).fill(face))
const patterns = {
  onePair: repeated(2),
  twoPairs: MAJOR_FACES.flatMap(first => MAJOR_FACES.filter(second => second < first)
    .map(second => [first, first, second, second])),
  threeOfAKind: repeated(3),
  smallStraight: [FACES.slice(0, 5)],
  largeStraight: [FACES.slice(1)],
  fullHouse: MAJOR_FACES.flatMap(triple => MAJOR_FACES.filter(pair => pair !== triple)
    .map(pair => [triple, triple, triple, pair, pair])),
  fourOfAKind: repeated(4),
  fiveOfAKind: repeated(5),
}

function sum(dice) {
  return dice.reduce((total, die) => total + die, 0)
}

function matchingDice(dice, pattern) {
  const remaining = [...pattern]
  return dice.flatMap((die, index) => {
    const position = remaining.indexOf(die)
    if (position === -1) return []
    remaining.splice(position, 1)
    return [index]
  })
}

export function scoringDice(dice, category) {
  if (category === 'chance') return dice
  let best = []
  let score = 0
  for (const pattern of patterns[category]) {
    if (matchingDice(dice, pattern).length === pattern.length) {
      const points = sum(pattern)
      if (points > score) {
        best = pattern
        score = points
      }
    }
  }
  return best
}

export function scoreCategory(dice, category) {
  return sum(scoringDice(dice, category))
}

export function bestTarget(dice, category) {
  if (category === 'chance') {
    const held = dice.flatMap((die, index) => die >= 4 ? [index] : [])
    const points = sum(held.map(index => dice[index])) + 3.5 * (5 - held.length)
    return { held, priority: points / 45 }
  }

  let best = { held: [], priority: 0 }
  for (const pattern of patterns[category]) {
    const held = matchingDice(dice, pattern)
    const missing = pattern.length - held.length
    const priority = (0.7 + 0.3 * sum(pattern) / MAX_SCORES[category]) * 0.42 ** missing
    if (priority > best.priority) best = { held, priority }
  }
  return best
}
