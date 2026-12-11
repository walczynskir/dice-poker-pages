import {
  availableCategories, canFinishTurn, canRoll, CATEGORIES, declareCategory, DICE_COUNT,
  finishTurn, needsDeclaration, rollDice, toggleHeldDie,
} from './engine.mjs'
import { bestTarget, MAX_SCORES, scoreCategory } from './scoring.mjs'

export const COMPUTER_DIFFICULTIES = Object.freeze(['easy', 'medium', 'hard'])
export const DEFAULT_DIFFICULTY = 'medium'

// Keep categories that are usually easier to score in reserve for later turns.
const futureValue = {
  onePair: 7, twoPairs: 8, threeOfAKind: 6, smallStraight: 5, largeStraight: 6,
  fullHouse: 8, fourOfAKind: 4, fiveOfAKind: 2, chance: 14,
}

function chooseCategory(game, rating) {
  let best
  let bestRating = -Infinity
  let bestPoints = -Infinity
  for (const category of availableCategories(game)) {
    const points = scoreCategory(game.turn.dice, category)
    const value = rating(category, points)
    if (value > bestRating || (value === bestRating && points > bestPoints)) {
      best = category
      bestRating = value
      bestPoints = points
    }
  }
  return best
}

function scoreChoice(game, difficulty) {
  return game.turn.declared ?? chooseCategory(game, (category, points) => (
    difficulty === 'hard'
      ? points - futureValue[category]
      : points / MAX_SCORES[category] * (category === 'chance' ? .65 : 1)
  ))
}

function targetChoice(game) {
  return game.turn.declared ?? chooseCategory(game, category => bestTarget(game.turn.dice, category).priority)
}

const handKey = dice => [...dice].sort((a, b) => a - b).join('')

// Count all orders of each multiset of rolled dice without repeating the scoring work.
const rollOutcomes = [[{ dice: [], ways: 1 }]]
for (let count = 1; count <= DICE_COUNT; count++) {
  const weights = new Map()
  for (const { dice, ways } of rollOutcomes[count - 1]) {
    for (let face = 1; face <= 6; face++) {
      const key = handKey([...dice, face])
      weights.set(key, (weights.get(key) ?? 0) + ways)
    }
  }
  rollOutcomes.push(Array.from(weights, ([key, ways]) => ({ dice: Array.from(key, Number), ways })))
}

const scoresByHand = new Map(rollOutcomes[DICE_COUNT].map(({ dice }) => [
  handKey(dice), Object.fromEntries(CATEGORIES.map(category => [category, scoreCategory(dice, category)])),
]))

function expectedHolds(game) {
  const { dice, declared } = game.turn
  const available = declared === null ? availableCategories(game) : [declared]
  const canKeepAll = canFinishTurn(game)
  const handValues = new Map()
  const value = finalDice => {
    const key = handKey(finalDice)
    if (!handValues.has(key)) {
      const scores = scoresByHand.get(key)
      handValues.set(key, Math.max(...available.map(category => scores[category] - futureValue[category])))
    }
    return handValues.get(key)
  }
  let best = []
  let bestValue = -Infinity
  const evaluated = new Set()
  for (let mask = 0; mask < 2 ** dice.length; mask++) {
    const held = dice.flatMap((_, index) => mask & (1 << index) ? [index] : [])
    const remaining = dice.length - held.length
    if (!remaining && !canKeepAll) continue
    const kept = held.map(index => dice[index])
    const key = handKey(kept)
    if (evaluated.has(key)) continue
    evaluated.add(key)
    const expected = rollOutcomes[remaining].reduce((total, { dice: rolled, ways }) =>
      total + ways * value([...kept, ...rolled]), 0) / 6 ** remaining
    if (expected > bestValue || (expected === bestValue && held.length > best.length)) {
      best = held
      bestValue = expected
    }
  }
  return best
}

export function computerTurn(game, rollDie, difficulty = DEFAULT_DIFFICULTY) {
  let current = game
  const rolls = []
  while (true) {
    if (needsDeclaration(current)) current = declareCategory(current, targetChoice(current))
    const { turn } = current
    if (turn.rolls >= 3) break
    if (turn.rolls > 0) {
      const canFinish = canFinishTurn(current)
      if (difficulty === 'easy' && canFinish && scoreCategory(turn.dice, scoreChoice(current, difficulty)) > 0) break
      const held = difficulty === 'hard'
        ? expectedHolds(current)
        : bestTarget(turn.dice, targetChoice(current)).held
      if (held.length === turn.dice.length && !canFinish) held.pop()
      for (const [index, isHeld] of turn.held.entries()) {
        if (isHeld !== held.includes(index)) current = toggleHeldDie(current, index)
      }
    }
    if (!canRoll(current)) break
    current = rollDice(current, rollDie)
    rolls.push(current.turn)
  }

  const category = scoreChoice(current, difficulty)
  const result = finishTurn(current, category)
  return { result, rolls, move: { category, score: result.scores[category], dice: current.turn.dice } }
}
