import { createGame, DECLARATION_ORDER, finishTurn, totalScore } from './engine.mjs'
import { COMPUTER_DIFFICULTIES, computerTurn, DEFAULT_DIFFICULTY } from './computer.mjs'

export const MAX_OPPONENTS = 3
export const STARTER_ORDERS = Object.freeze(['next', 'random'])

export function validOpponentCount(count) {
  return Number.isInteger(count) && count >= 1 && count <= MAX_OPPONENTS
}

export function chooseMatchStarter(order, previous, playerCount, random = Math.random) {
  if (order === 'random') return Math.floor(random() * playerCount)
  return previous !== null && previous + 1 < playerCount ? previous + 1 : 0
}

export function createMatch({
  mode = 'single', declarationAt = null, opponents = 2, difficulty = DEFAULT_DIFFICULTY, starter = null,
} = {}) {
  if (!validOpponentCount(opponents)) {
    throw new RangeError('Choose one to three computer opponents')
  }
  if (!['single', 'full'].includes(mode)) throw new RangeError('Invalid match mode')
  if (!COMPUTER_DIFFICULTIES.includes(difficulty)) throw new RangeError('Invalid computer difficulty')
  if (starter !== null && (!Number.isInteger(starter) || starter < 0 || starter > opponents)) {
    throw new RangeError('Invalid starting seat')
  }

  const rules = mode === 'full' ? [...DECLARATION_ORDER] : [declarationAt]
  return {
    mode, difficulty, starter, rules, pastRounds: [], lastMoves: [], statsDifficulty: null,
    players: Array.from({ length: opponents + 1 }, () => createGame(rules[0])),
  }
}

export function withHuman(match, action, ...args) {
  return { ...match, players: [action(match.players[0], ...args), ...match.players.slice(1)] }
}

export function isRoundOver(match) {
  return match.players.every(player => player.turn === null)
}

export function isMatchOver(match) {
  return match.pastRounds.length === match.rules.length - 1 && isRoundOver(match)
}

export function matchTotals(match) {
  return match.players.map((player, index) =>
    totalScore(player) + match.pastRounds.reduce((total, scores) => total + scores[index], 0))
}

export function nextRound(match) {
  if (!isRoundOver(match) || isMatchOver(match)) throw new Error('No next game available')
  const pastRounds = [...match.pastRounds, match.players.map(totalScore)]
  return {
    ...match, pastRounds, lastHumanMove: null, lastMoves: [],
    players: match.players.map(() => createGame(match.rules[pastRounds.length])),
  }
}

function resolveOpponentTurns(match, first, rollDie) {
  const players = [...match.players]
  const lastMoves = [...(match.lastMoves ?? [])]
  const turns = []
  for (let player = first; player < players.length; player++) {
    if (!players[player].turn) continue
    const { result, move, rolls } = computerTurn(players[player], rollDie, match.difficulty)
    players[player] = result
    lastMoves[player - 1] = move
    turns.push({ player, rolls })
  }
  let { statsDifficulty } = match
  // An older save can start tracking once we know the computers have yet to play.
  if (statsDifficulty === undefined && !match.pastRounds.length && match.players.slice(1)
    .every(player => Object.values(player.scores).every(score => score === null))) statsDifficulty = null
  if (turns.length && statsDifficulty !== undefined) {
    statsDifficulty ??= match.difficulty
    if (statsDifficulty !== match.difficulty) statsDifficulty = 'mixedDifficulty'
  }
  return { match: { ...match, players, lastMoves, statsDifficulty }, turns }
}

export function resolveOpeningTurns(match, rollDie) {
  return match.starter ? resolveOpponentTurns(match, match.starter, rollDie) : { match, turns: [] }
}

export function resolveHumanTurn(match, category = match.players[0].turn?.declared, rollDie) {
  const updated = withHuman(match, finishTurn, category)
  updated.lastHumanMove = {
    category, score: updated.players[0].scores[category], dice: match.players[0].turn.dice,
  }
  return resolveOpponentTurns(updated, 1, rollDie)
}

export function finishHumanTurn(match, category, rollDie) {
  return resolveHumanTurn(match, category, rollDie).match
}
