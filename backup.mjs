import { DECLARATION_ORDER } from './src/engine.mjs'
import { COMPUTER_DIFFICULTIES } from './src/computer.mjs'
import { MAX_OPPONENTS, STARTER_ORDERS, validOpponentCount } from './src/match.mjs'
import { hasFinalScores, themeRewards } from './src/progress.mjs'
import { languages } from './strings.mjs'

export const welcomePreference = 'games-chest-dice-poker-hide-welcome'
export const PLAYER_NAME_LIMIT = 16

const isBoolean = value => typeof value === 'boolean'
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const matchId = /^(?:[\da-f]{32}|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/i
export const OUTCOMES = ['wins', 'losses', 'ties']
export const RESULT_DIFFICULTIES = [...COMPUTER_DIFFICULTIES, 'mixedDifficulty', 'unknownDifficulty']

function validOptions(value) {
  if (!isObject(value) || !['single', 'full'].includes(value.mode)
    || !DECLARATION_ORDER.includes(value.declarationAt)
    || (!validOpponentCount(value.opponents) && value.opponents !== 4)) return false
  return Object.keys(value).every(key => ['mode', 'declarationAt', 'opponents', 'difficulty', 'starterOrder'].includes(key))
    && (!Object.hasOwn(value, 'difficulty') || COMPUTER_DIFFICULTIES.includes(value.difficulty))
    && (!Object.hasOwn(value, 'starterOrder') || STARTER_ORDERS.includes(value.starterOrder))
}

function validResults(value) {
  return isObject(value) && Object.entries(value).every(([id, result]) => matchId.test(id) && (
    OUTCOMES.includes(result) || (isObject(result)
      && OUTCOMES.includes(result.outcome) && RESULT_DIFFICULTIES.includes(result.difficulty)
      && (Object.keys(result).length === 2 || (Object.keys(result).length === 4 && hasFinalScores(result))))
  ))
}

function validUnlocks(value) {
  return Array.isArray(value) && value.length <= Object.keys(themeRewards).length
    && new Set(value).size === value.length
    && value.every(id => typeof id === 'string' && Object.hasOwn(themeRewards, id))
}

const legacySchema = {
  game: 'dice-poker',
  languages,
  options: { undo: isBoolean, hideWelcome: isBoolean, options: validOptions },
  validProgress: value => isObject(value) && validResults(value.results)
    && (Object.hasOwn(value, 'unlockedThemes')
      ? Object.keys(value).length === 2 && validUnlocks(value.unlockedThemes)
      : Object.keys(value).length === 1),
}
const paceSchema = {
  ...legacySchema,
  options: { ...legacySchema.options, playPace: value => ['fast', 'normal', 'slow'].includes(value) },
}
const turnSchema = {
  ...paceSchema,
  options: { ...paceSchema.options, confirmOpponentTurn: isBoolean },
}
const avatarSchema = {
  ...turnSchema,
  options: {
    ...turnSchema.options, avatarsLocked: isBoolean,
    names: value => Array.isArray(value) && value.length <= 5
      && value.every(name => typeof name === 'string' && name.length <= PLAYER_NAME_LIMIT),
  },
}
const scorecardSchema = {
  ...avatarSchema,
  options: { ...avatarSchema.options, scoreTotalOnTop: isBoolean },
}
const suggestionSchema = {
  ...scorecardSchema,
  options: { ...scorecardSchema.options, suggestCategories: isBoolean },
}
const schema = {
  ...suggestionSchema,
  options: { ...suggestionSchema.options, scorecardTurnOrder: isBoolean },
}

export function makeBackup(preferences, results, hideWelcome, unlockedThemes) {
  return GamesChestBackup.stringify({ ...preferences, hideWelcome }, { results, unlockedThemes }, schema)
}

export function readBackup(source) {
  for (const candidate of [schema, suggestionSchema, scorecardSchema, avatarSchema, turnSchema, paceSchema, legacySchema]) {
    try {
      const { preferences: { hideWelcome, ...preferences }, progress } = GamesChestBackup.parse(source, candidate)
      if (preferences.options.opponents === 4) preferences.options.opponents = MAX_OPPONENTS
      return { preferences, hideWelcome, results: progress.results, unlockedThemes: progress.unlockedThemes ?? [] }
    } catch (error) {
      if (error.code !== 'invalid' || candidate === legacySchema) throw error
    }
  }
}

export function combineResults(current, imported) {
  return { ...imported, ...current }
}
