import { CATEGORIES, scoreCategory } from './scoring.mjs'

export { CATEGORIES }
export const DECLARATION_ORDER = Object.freeze([null, 2, 1, 0])

export const DICE_COUNT = 5
const SIDES = 6
const MAX_ROLLS = 3

function createTurn() {
  return { dice: [], held: Array(DICE_COUNT).fill(false), rolls: 0, declared: null }
}

export function createGame(declarationAt = null) {
  if (!DECLARATION_ORDER.includes(declarationAt)) {
    throw new RangeError('Invalid declaration rule')
  }
  return {
    declarationAt,
    scores: Object.fromEntries(CATEGORIES.map(category => [category, null])),
    turn: createTurn(),
  }
}

export function availableCategories(game) {
  return CATEGORIES.filter(category => game.scores[category] === null)
}

export function totalScore(game) {
  return CATEGORIES.reduce((total, category) => total + (game.scores[category] ?? 0), 0)
}

export function needsDeclaration(game) {
  const { turn, declarationAt } = game
  return turn !== null && turn.rolls === declarationAt && turn.declared === null
}

export function declareCategory(game, category) {
  if (!needsDeclaration(game) || !availableCategories(game).includes(category)) {
    throw new Error('Declaration unavailable')
  }
  return { ...game, turn: { ...game.turn, declared: category } }
}

export function canRoll(game) {
  const { turn } = game
  return turn !== null && !needsDeclaration(game) && turn.rolls < MAX_ROLLS
    && turn.held.some(held => !held)
}

function randomDie() {
  return 1 + Math.floor(Math.random() * SIDES)
}

export function rollDice(game, rollDie = randomDie) {
  if (!canRoll(game)) {
    throw new Error('No roll available')
  }

  const { turn } = game
  const dice = turn.held.map((held, index) => {
    const value = held ? turn.dice[index] : rollDie()
    if (!Number.isInteger(value) || value < 1 || value > SIDES) {
      throw new RangeError('Die must show an integer from 1 to 6')
    }
    return value
  })

  return { ...game, turn: { ...turn, dice, rolls: turn.rolls + 1 } }
}

export function toggleHeldDie(game, index) {
  const { turn } = game
  if (turn === null || turn.rolls === 0 || turn.rolls === MAX_ROLLS) {
    throw new Error('Dice can be held between rolls')
  }
  if (!Number.isInteger(index) || index < 0 || index >= DICE_COUNT) {
    throw new RangeError('Invalid die index')
  }

  const held = [...turn.held]
  held[index] = !held[index]
  return { ...game, turn: { ...turn, held } }
}

export function canFinishTurn(game) {
  const { turn, declarationAt } = game
  return turn !== null && turn.rolls > 0 && (declarationAt === null || turn.declared !== null)
}

export function finishTurn(game, category = game.turn?.declared) {
  if (!canFinishTurn(game)) throw new Error('Turn cannot be scored yet')
  const available = availableCategories(game)
  if (!available.includes(category) || (game.turn.declared !== null && category !== game.turn.declared)) {
    throw new Error('Category is unavailable')
  }
  return {
    ...game,
    scores: { ...game.scores, [category]: scoreCategory(game.turn.dice, category) },
    turn: available.length === 1 ? null : createTurn(),
  }
}
