import {
  availableCategories, canFinishTurn, canRoll, CATEGORIES, DICE_COUNT, declareCategory, needsDeclaration,
  rollDice, toggleHeldDie, totalScore,
} from './src/engine.mjs'
import {
  chooseMatchStarter, createMatch, isMatchOver, isRoundOver, matchTotals, MAX_OPPONENTS, nextRound,
  resolveHumanTurn, resolveOpeningTurns, STARTER_ORDERS, withHuman,
} from './src/match.mjs'
import { CATEGORIES_BY_RARITY, scoreCategory, scoringDice } from './src/scoring.mjs'
import { COMPUTER_DIFFICULTIES, DEFAULT_DIFFICULTY } from './src/computer.mjs'
import { earnedThemes, opponentTrends, themeRewardProgress, themeRewards, TREND_WINDOW } from './src/progress.mjs'
import {
  combineResults, makeBackup, OUTCOMES, PLAYER_NAME_LIMIT, readBackup, RESULT_DIFFICULTIES, welcomePreference,
} from './backup.mjs'
import { languages, translate } from './strings.mjs?v=1.0.0'
import { mountGameHeader } from './vendor/games-chest-ui/game-header.js'
import { mountGamePage } from './vendor/games-chest-ui/game-page.js?v=0.56.2'
import { getInitialDiceLayout, placeDie, scatterDice } from './vendor/games-chest-ui/dice-motion.mjs'
import { dieFace, mountDiceView } from './vendor/games-chest-ui/dice-view.mjs'
import { mountDiceRenderer } from './vendor/games-chest-ui/die-renderer.mjs'
import { withPlayerTurnIndicator } from './vendor/games-chest-ui/player-avatar.js'
import { avatarEditingText, createAvatarEditor } from './vendor/games-chest-ui/shared-player-editor.js'
import { mountScorecard } from './vendor/games-chest-ui/scorecard.js'
import { mountSettingsDialog } from './vendor/games-chest-ui/shared-settings.js?v=0.58.1'
import { createUndoHistory, renderUndoButtons, undoRedoText } from './vendor/games-chest-ui/shared-undo-redo.js'

const $ = id => document.getElementById(id)
const root = document.documentElement
const page = $('game-page')
const gamePage = mountGamePage(page, {
  header: $('game-header'),
  main: $('game'),
  progress: $('my-progress'),
  toolbar: $('toolbar'),
  board: $('game').querySelector('.play-layout'),
  footer: page.querySelector('[data-gc-footer]'),
})
let expandedPage = false
const prefsKey = 'games-chest.dice-poker.preferences'
const scorecardCollapsedKey = 'games-chest.dice-poker.scorecard-collapsed'
const matchKey = 'games-chest.dice-poker.match.v1'
const resultKey = 'games-chest.dice-poker.results'
const unlockKey = 'games-chest.dice-poker.unlocked-themes'
const { catalogue } = GamesChestThemeGallery
const themeIds = [...catalogue.selectableIds, ...catalogue.scenicIds]
const rules = new Map([[null, 'none'], [2, 'afterTwo'], [1, 'afterOne'], [0, 'before']])
const playPaces = {
  fast: { speed: 1, betweenRolls: 260, reducedMotion: 420, result: 700 },
  normal: { speed: .85, betweenRolls: 700, reducedMotion: 700, result: 1100 },
  slow: { speed: .7, betweenRolls: 1200, reducedMotion: 1200, result: 1700 },
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

function write(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    $('save-note').textContent = t('saveError')
    return false
  }
}

function createMatchId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)),
    word => word.toString(16).padStart(8, '0')).join('')
}

const preferences = {
  language: 'pl', theme: 'classic', contrast: false, large: false, undo: false, playPace: 'fast',
  confirmOpponentTurn: true, scoreTotalOnTop: true, scorecardTurnOrder: true, suggestCategories: false,
  avatarsLocked: false, names: [],
  options: { mode: 'single', declarationAt: null, opponents: 2, difficulty: DEFAULT_DIFFICULTY, starterOrder: 'next' },
  ...read(prefsKey),
}
if (!languages.includes(preferences.language)) preferences.language = 'pl'
if (!Object.hasOwn(playPaces, preferences.playPace)) preferences.playPace = 'fast'
if (typeof preferences.confirmOpponentTurn !== 'boolean') preferences.confirmOpponentTurn = true
if (typeof preferences.scoreTotalOnTop !== 'boolean') preferences.scoreTotalOnTop = true
if (typeof preferences.scorecardTurnOrder !== 'boolean') preferences.scorecardTurnOrder = true
if (typeof preferences.suggestCategories !== 'boolean') preferences.suggestCategories = false
if (typeof preferences.avatarsLocked !== 'boolean') preferences.avatarsLocked = false
if (!Array.isArray(preferences.names)) preferences.names = []
if (preferences.options?.opponents === 4) preferences.options.opponents = MAX_OPPONENTS
if (!COMPUTER_DIFFICULTIES.includes(preferences.options?.difficulty)) {
  preferences.options.difficulty = DEFAULT_DIFFICULTY
}
if (!STARTER_ORDERS.includes(preferences.options.starterOrder)) preferences.options.starterOrder = 'next'

const saved = read(matchKey)
const restored = saved?.id && Array.isArray(saved.match?.players) && saved.match.players[0]?.scores
  && Array.isArray(saved.match.rules) && Array.isArray(saved.match.pastRounds)
let results = read(resultKey) ?? {}
let unlockedThemes = earnedThemes(themeRewardProgress(results), savedUnlocks())
if (!canSelectTheme(preferences.theme, unlockedThemes)) preferences.theme = 'classic'
let match = restored ? saved.match : createMatch(preferences.options)
let matchId = restored ? saved.id : createMatchId()
let started = restored && saved.started
let history = createUndoHistory(restored ? saved.history : undefined)
let rolling = false
let opponentReplay
let configureNewGame = true
let pendingBackup
let scorecardExpanded = read(scorecardCollapsedKey) !== true
let fullscreenScorecardExpanded = false
const portraitFullscreen = matchMedia('(orientation: portrait)')

const t = (key, values) => translate(preferences.language, key, values)
const formatNumber = value => new Intl.NumberFormat(preferences.language).format(value)
const defaultPlayerName = index => index ? t('computer', { n: formatNumber(index) }) : t('you')
const playerName = index => preferences.names[index] || defaultPlayerName(index)
const seatAvatars = ['artist', 'robot', 'astronaut', 'detective', 'dragon']
// Seat indices follow the engine's turn order, starting at the bottom of the table.
const seatsByPlayerCount = {
  2: ['bottom', 'top'],
  3: ['bottom', 'left', 'right'],
  4: ['bottom', 'left', 'top', 'right'],
  5: ['bottom', 'left', 'top-left', 'top-right', 'right'],
}
const avatarLabels = {
  Anuluj: 'cancel', Zamknij: 'close', Zapisz: 'save',
  'Nie udało się zapisać ustawień.': 'saveError',
}
const avatars = createAvatarEditor({
  storageKey: 'games-chest.dice-poker.avatars.v1',
  defaultPhotos: seatAvatars,
  playerName,
  defaultName: defaultPlayerName,
  getName: index => preferences.names[index] ?? '',
  maxNameLength: PLAYER_NAME_LIMIT,
  language: () => preferences.language,
  translate: label => Object.hasOwn(avatarLabels, label) ? t(avatarLabels[label]) : label,
  editing: {
    isLocked: () => preferences.avatarsLocked,
    save(index, { name, locked }) {
      const names = Array.from({ length: Math.max(index + 1, preferences.names.length) },
        (_, seat) => seat === index ? name.trim() : preferences.names[seat] ?? '')
      return savePlayerPreferences({ names, avatarsLocked: locked })
    },
  },
  onSave: updateAppearance,
  onClose: () => {
    if (preferences.avatarsLocked) GamesChestToolbar.focus($('settings-button'))
  },
})
const scorecard = mountScorecard($('card'))
const progressCard = mountScorecard($('progress-results'))
const initialDiceLayout = getInitialDiceLayout(DICE_COUNT)
const diceView = mountDiceView($('dice'), {
  count: DICE_COUNT,
  heldRack: $('held-dice'),
  label: (index, { value }) => `${t('die', { n: formatNumber(index + 1) })} · ${formatNumber(value)}`,
  onSelect: index => {
    if (rolling) return
    change(withHuman(match, toggleHeldDie, index), { undo: false })
  },
})

function make(tag, text, className) {
  const element = document.createElement(tag)
  if (text !== undefined) element.textContent = text
  if (className) element.className = className
  return element
}

function accessible(element, name) {
  element.setAttribute('aria-label', name)
  element.title = name
}

function savedUnlocks() {
  const saved = read(unlockKey)
  return Array.isArray(saved) ? saved : []
}

function updateThemeUnlocks(progress = themeRewardProgress(results)) {
  const saved = savedUnlocks()
  unlockedThemes = earnedThemes(progress, [...unlockedThemes, ...saved])
  if (unlockedThemes.some(id => !saved.includes(id))) write(unlockKey, unlockedThemes)
}

function canSelectTheme(id, unlocked) {
  return themeIds.includes(id) && (!Object.hasOwn(themeRewards, id) || unlocked.includes(id))
}

function galleryEntries() {
  const progress = themeRewardProgress(results)
  updateThemeUnlocks(progress)
  return themeIds.map(id => {
    const entry = { id, label: catalogue.name(id, preferences.language), available: canSelectTheme(id, unlockedThemes) }
    if (!Object.hasOwn(themeRewards, id)) return entry
    const { metric, goal } = themeRewards[id]
    const description = metric === 'completed' ? GamesChestThemeGallery.completed : t('wins')
    return { ...entry, reward: { goal, count: progress[metric], description } }
  })
}

const themePreviews = new Map()
const previewDice = [
  { value: 5, x: .36, y: .16, angle: -22 },
  { value: 5, x: .64, y: .16, angle: 5 },
  { value: 2, x: .17, y: .69, angle: -7 },
  { value: 4, x: .51, y: .77, angle: 15 },
  { value: 6, x: .83, y: .60, angle: -18 },
]
// Die faces from the shared view define the pip grid used by the renderer.
const previewPips = Array.from({ length: 7 }, (_, value) =>
  Array.from(dieFace(value).children, ({ style }) =>
    (Number(style.gridRowStart) - 1) * 3 + Number(style.gridColumnStart)))

function themePreview({ id }) {
  if (themePreviews.has(id)) return themePreviews.get(id)

  const scene = make('span', undefined, 'poker-theme-preview gc-theme-preview-scene')
  scene.dataset.gcPalette = id
  const felt = make('span', undefined, 'poker-theme-preview__felt gc-theme-panel gc-theme-felt')
  felt.setAttribute('data-gc-table-felt', '')
  const rack = make('span', undefined, 'poker-theme-preview__dice')
  const dice = previewDice.map(({ value, ...pose }) => {
    const die = make('span', undefined, 'die-button')
    const camera = make('span', undefined, 'die-camera')
    const cube = make('span', undefined, 'die-cube')
    const [side, front] = [1, 2, 3].filter(face => face !== Math.min(value, 7 - value))
    cube.dataset.value = String(value)
    cube.append(...[value, side, 7 - value, 7 - side, 7 - front, front].map(dieFace))
    camera.append(make('span', undefined, 'die-shadow'), cube)
    die.append(camera)
    placeDie(die, pose)
    return die
  })
  rack.append(...dice)
  felt.append(rack)
  scene.append(felt)
  mountDiceRenderer(rack, dice, previewPips)
  themePreviews.set(id, scene)
  return scene
}

const undoButtons = { undo: $('undo'), redo: $('redo') }
const updateTheme = GamesChestThemeGallery.mountTrigger($('theme'), {
  dialog: $('theme-gallery'),
  open: () => GamesChestThemeGallery.open($('theme-gallery'), {
    entries: galleryEntries(),
    current: preferences.theme,
    trigger: $('theme'),
    preview: themePreview,
    choose: theme => setPreference('theme', theme),
  }),
})
const updateLanguageFlag = mountGameHeader($('game-header'), {
  brand: $('brand'),
  language: $('language'),
  theme: $('theme'),
  contrast: $('contrast'),
  textSize: $('large-text').labels[0],
})

const newGameForm = $('new-game-form')
const newGameFields = newGameForm.elements
const openNewGame = GamesChestNewGameDialog.mount($('new-game'), { sharedWindow: true })
const updateNewGame = GamesChestNewGame.mount($('new-game-controls'), {
  startId: 'new-start',
  optionsId: 'new-options',
  dialog: $('new-game'),
  onStart: startNewGame,
  onOptions: opener => { if (!rolling) showNewGame(opener, true) },
})
const updateToolbar = GamesChestToolbar.mount($('toolbar'))

const gameSettings = mountSettingsDialog($('settings'), {
  sharedWindow: true,
  opener: $('settings-button'),
  restoreFocus: () => GamesChestToolbar.focus($('settings-button')),
});
const paintProgressOverview = GamesChestProgressOverview.mount({
  trigger: $('my-progress'), dialog: $('progress'),
})
const renderHelp = GamesChestHelpDialog.mount($('help'), {
  opener: $('help-button'),
  restoreFocus: () => GamesChestToolbar.focus($('help-button')),
})
const backupDialog = $('backup-confirm')
const openBackupConfirmation = GamesChestDialogWindow.mountConfirmation(backupDialog, {
  beforeConfirm: applyBackup,
})
const categoryPicker = GamesChestDialogWindow.mount($('category-picker'), {
  accentHeader: true,
  headingId: 'category-title',
  restoreFocus: () => {
    const opener = $('choose-category')
    if (!opener.hidden && !opener.disabled) opener.focus({ preventScroll: true })
  },
})

function refreshAppearance() {
  root.lang = preferences.language
  root.dir = preferences.language === 'ar' ? 'rtl' : 'ltr'
  root.dataset.gcPalette = preferences.contrast ? 'contrast' : preferences.theme
  root.dataset.theme = root.dataset.gcPalette
  const illustrated = Object.hasOwn(themeRewards, root.dataset.theme)
  if (illustrated) root.dataset.scenicReward = root.dataset.theme
  else delete root.dataset.scenicReward
  $('table').classList.toggle('gc-theme-scene-table', illustrated)
  root.toggleAttribute('data-high-contrast', preferences.contrast)
  root.toggleAttribute('data-large-text', preferences.large)
  $('language').value = preferences.language
  $('large-text').checked = preferences.large
  $('contrast').setAttribute('aria-pressed', String(preferences.contrast))
  $('undo-enabled').checked = preferences.undo
  $('computer-difficulty').value = preferences.options.difficulty
  $('play-pace').value = preferences.playPace
  $('confirm-opponent-turn').checked = preferences.confirmOpponentTurn
  $('score-total-on-top').checked = preferences.scoreTotalOnTop
  $('scorecard-turn-order').checked = preferences.scorecardTurnOrder
  $('suggest-categories').checked = preferences.suggestCategories
  $('avatars-locked').checked = preferences.avatarsLocked
  if (!preferences.confirmOpponentTurn) opponentReplay?.advance?.()
  for (const element of document.querySelectorAll('[data-text]')) {
    element.textContent = t(element.dataset.text)
  }
  for (const label of newGameForm.querySelectorAll('[data-number]')) {
    label.textContent = formatNumber(Number(label.dataset.number))
  }
  document.title = `${t('title')} – Games Chest`
  accessible($('language'), t('language'))
  updateLanguageFlag?.()
  accessible($('large-text'), t('large'))
  accessible($('contrast'), t('highContrast'))
  renderHelp({ heading: t('help'), closeLabel: t('close') })
  gameSettings.render(preferences.language)
  for (const [id, label] of [['game-picker-button', 'games'], ['help-button', 'help'], ['settings-button', 'settings']]) {
    accessible($(id), t(label))
  }
  for (const [key, button] of Object.entries(undoButtons)) {
    const label = undoRedoText(key, preferences.language)
    accessible(button, label)
    button.querySelector('[data-gc-toolbar-label]').textContent = label
  }
  $('undo-label').textContent = undoRedoText('undoRedo', preferences.language)
  $('undo-help').textContent = undoRedoText('helpUndo', preferences.language)
  $('settings').querySelector('[aria-controls="undo-help"]').setAttribute('aria-label', $('undo-label').textContent)
  $('play-pace-info').setAttribute('aria-label', t('playPace'))
  $('computer-difficulty-info').setAttribute('aria-label', t('computerDifficulty'))
  $('confirm-opponent-turn-info').setAttribute('aria-label', t('confirmOpponentTurn'))
  $('score-total-info').setAttribute('aria-label', t('scoreTotalOnTop'))
  $('scorecard-turn-order-info').setAttribute('aria-label', t('scorecardTurnOrder'))
  $('suggest-categories-info').setAttribute('aria-label', t('suggestCategories'))
  const lockLabel = avatarEditingText('label', preferences.language)
  $('avatars-lock-label').textContent = lockLabel
  $('avatars-lock-info').setAttribute('aria-label', lockLabel)
  $('avatars-lock-help').textContent = avatarEditingText('detail', preferences.language)
  $('dice').setAttribute('aria-label', t('title'))
  $('table-players').setAttribute('aria-label', t('tablePlayers'))
  $('toolbar').setAttribute('aria-label', t('title'))
  updateTheme(catalogue.name(preferences.theme, preferences.language), t('theme'))
  const swatch = $('theme').querySelector('.gc-theme-swatch')
  swatch.dataset.gcPalette = catalogue.palette(preferences.theme)
  Array.from($('table-players').children).forEach((seat, index) => seat.firstElementChild.replaceWith(seatAvatar(index)))
  setupCard()
  renderProgress()
}

function setPreference(key, value) {
  preferences[key] = value
  write(prefsKey, preferences)
  updateAppearance()
}

function savePlayerPreferences(changes) {
  const next = { ...preferences, ...changes }
  if (!write(prefsKey, next)) return false
  Object.assign(preferences, changes)
  return true
}

function updateAppearance() {
  refreshAppearance()
  render()
}

function commit() {
  write(matchKey, { id: matchId, started, match, history: history.save() })
}

function record(outcome, totals) {
  results = combineResults(read(resultKey) ?? {}, results)
  if (Object.hasOwn(results, matchId)) return
  const difficulty = (match.statsDifficulty === null ? match.difficulty : match.statsDifficulty) ?? 'unknownDifficulty'
  results[matchId] = totals ? { outcome, difficulty, totals, completedAt: Date.now() } : { outcome, difficulty }
  write(resultKey, results)
  updateThemeUnlocks()
  renderProgress()
}

function winners(totals = matchTotals(match)) {
  const highest = Math.max(...totals)
  return totals.flatMap((score, index) => score === highest ? [index] : [])
}

function recordOutcome() {
  if (!isMatchOver(match)) return
  const totals = matchTotals(match)
  const top = winners(totals)
  record(top.includes(0) ? (top.length === 1 ? 'wins' : 'ties') : 'losses', totals)
}

function change(next, { action = false, undo = true } = {}) {
  if (undo) history.remember(match)
  if (action) started = true
  match = next
  commit()
  if (!opponentReplay) recordOutcome()
  render()
}

function restoreHistory(move) {
  if (rolling) return
  const previous = history[move](match)
  if (!previous) return
  match = previous
  commit()
  render()
}

function showNewGame(opener, configure) {
  configureNewGame = configure
  const { mode, declarationAt, opponents, starterOrder } = preferences.options
  newGameFields.mode.value = mode
  newGameFields.declaration.value = declarationAt === null ? 'none' : String(declarationAt)
  newGameFields.opponents.value = String(opponents)
  newGameFields.starterOrder.value = starterOrder
  $('replacement').hidden = !started || isMatchOver(match)
  $('new-game-options').hidden = !configure
  refreshModeForm()
  openNewGame({ opener, initialFocus: configure ? $('mode-field').querySelector(':checked') : undefined })
}

function refreshModeForm() {
  const full = newGameFields.mode.value === 'full'
  $('declaration-field').hidden = full
  $('full-rules').hidden = !full
}

function startNewGame(opener) {
  if (rolling) return
  if (started && !isMatchOver(match)) showNewGame(opener, false)
  else startMatch(preferences.options)
}

function startMatch(options) {
  const previous = match.starter ?? (started ? 0 : null)
  const starter = chooseMatchStarter(options.starterOrder, previous, options.opponents + 1)
  const next = createMatch({ ...options, starter })
  if (started && !isMatchOver(match)) record('losses')
  preferences.options = options
  write(prefsKey, preferences)
  match = next
  matchId = createMatchId()
  started = false
  history.clear()
  setupCard()
  playOpeningTurns(next, false)
}

function scorecardSeats() {
  const firstSeat = preferences.scorecardTurnOrder ? match.starter ?? 0 : 0
  return match.players.map((_, offset) => (firstSeat + offset) % match.players.length)
}

function setupCard() {
  scorecard.configure({
    categoryLabel: t('category'),
    totalLabel: t('total'),
    totalPosition: preferences.scoreTotalOnTop ? 'top' : 'bottom',
    columns: scorecardSeats().map(index => ({
      label: index ? formatNumber(index) : playerName(index),
      accessibleLabel: playerName(index),
      highlight: index === 0,
    })),
    categories: CATEGORIES.map(id => ({ id, label: t(id) })),
  })
}

function updateFullscreenScorecard(active) {
  const game = $('game')
  const layout = active ? (portraitFullscreen.matches ? 'portrait' : 'landscape') : null
  const previousLayout = game.getAttribute('data-fullscreen-layout')
  if (layout !== previousLayout) {
    if (layout) game.dataset.fullscreenLayout = layout
    else game.removeAttribute('data-fullscreen-layout')
    fullscreenScorecardExpanded = false
    if (layout === 'landscape') {
      $('landscape-turn').append($('turn-heading'), $('turn-status'))
      $('landscape-turn').after($('table-actions'))
    } else if (previousLayout === 'landscape') {
      $('table-players').after($('turn-heading'))
      $('table').append($('turn-status'))
      $('table').after($('table-actions'))
    }
  }
  const expanded = active ? fullscreenScorecardExpanded : scorecardExpanded
  $('card').toggleAttribute('data-collapsed', !expanded)
  $('scorecard-toggle').setAttribute('aria-expanded', String(expanded))
}

function categoryAction(game) {
  if (needsDeclaration(game)) return 'declareCategory'
  if (game.declarationAt === null && canFinishTurn(game)) return 'chooseCategory'
  return null
}

function pointsText(points) {
  return t('categoryPoints', { points: formatNumber(points) })
}

function categoryScore(game, category) {
  return `${t(category)} · ${pointsText(scoreCategory(game.turn.dice, category))}`
}

function openCategoryPicker() {
  const game = match.players[0]
  const action = categoryAction(game)
  if (rolling || !action) return
  const { dice } = game.turn
  const options = availableCategories(game).map(category => {
    const points = dice.length ? scoreCategory(dice, category) : null
    const option = make('label', undefined, 'gc-dialog-button')
    option.dataset.category = category
    const input = make('input')
    input.type = 'radio'
    input.name = 'category'
    input.value = category
    option.append(input, make('span', t(category)))
    if (points !== null) option.append(make('bdi', pointsText(points)))
    return { category, option, points }
  })
  const byRarity = (a, b) => CATEGORIES_BY_RARITY.indexOf(a.category) - CATEGORIES_BY_RARITY.indexOf(b.category)
  const matching = options.filter(option => option.points > 0).sort(byRarity)
  const other = options.filter(option => !option.points)
  const choosingScore = action === 'chooseCategory'
  if (choosingScore) other.sort(byRarity)
  const suggestionOptions = !matching.length && choosingScore ? other : matching
  const suggested = preferences.suggestCategories ? suggestionOptions.shift() : undefined
  categoryPicker.render({ heading: t(action), closeLabel: t('close') })
  $('category-dice').hidden = !dice.length
  $('category-dice').setAttribute('aria-label', dice.map(formatNumber).join(' · '))
  $('category-dice').replaceChildren(...dice.map(dieFace))
  $('suggested-category').hidden = !suggested
  $('suggested-title').textContent = t(suggested?.points === 0 ? 'suggestedScratch' : 'suggested')
  $('suggested-option').replaceChildren(...(suggested ? [suggested.option] : []))
  $('matching-categories').hidden = !matching.length
  $('matching-options').replaceChildren(...matching.map(({ option }) => option))
  $('other-categories').hidden = !other.length
  const otherTitle = choosingScore ? 'scratchCategory' : 'otherCategories'
  $('other-category-title').textContent = t(dice.length ? otherTitle : 'availableCategories')
  $('other-options').replaceChildren(...other.map(({ option }) => option))
  $('confirm-category').textContent = t(action === 'declareCategory' ? 'declareCategory' : 'saveScore')
  $('confirm-category').disabled = true
  $('category-selection').textContent = ''
  categoryPicker.open()
}

function chooseCategory(category) {
  const game = match.players[0]
  const action = categoryAction(game)
  if (rolling || !action || !availableCategories(game).includes(category)) return
  $('category-picker').close()
  if (action === 'declareCategory') {
    change(withHuman(match, declareCategory, category), { action: true })
    focusTurnAction()
  } else {
    scoreTurn(category)
  }
}

function scoreTurn(category) {
  if (rolling) return
  const resolved = resolveHumanTurn({ ...match, difficulty: preferences.options.difficulty }, category)
  if (resolved.turns.length) return replayOpponentTurns(resolved, match, true)
  change(resolved.match, { action: true })
  focusAfterTurn()
}

function playOpeningTurns(next, undo) {
  const resolved = resolveOpeningTurns({ ...next, difficulty: preferences.options.difficulty })
  if (resolved.turns.length) return replayOpponentTurns(resolved, next, undo)
  change(resolved.match, { undo })
  if (undo) focusTurnAction()
}

async function replayOpponentTurns(resolved, previous, undo) {
  const replay = {
    previous, player: resolved.turns[0].player, turn: null, layout: initialDiceLayout, move: null,
    pending: new Set(resolved.turns.map(({ player }) => player)),
  }
  opponentReplay = replay
  rolling = true
  // Save the resolved round together with its undo entry before showing it.
  change(resolved.match, { action: true, undo })
  const table = $('table')
  const { top } = table.getBoundingClientRect()
  const { bottom } = $('table-actions').getBoundingClientRect()
  if (top < 0 || bottom > window.innerHeight) table.scrollIntoView({ block: 'start', behavior: 'instant' })
  $('turn-counter').focus({ preventScroll: true })
  try {
    for (const { player, rolls } of resolved.turns) {
      replay.player = player
      replay.layout = initialDiceLayout
      replay.move = null
      for (const turn of rolls) {
        replay.turn = turn
        replay.layout = scatterDice(replay.layout, turn.held)
        render()
        const animate = diceView.canAnimate()
        if (animate) await diceView.animate(rollingIndices(turn.held), replay.layout, 1.4 * playPaces[preferences.playPace].speed)
        if (turn !== rolls.at(-1)) {
          const pace = playPaces[preferences.playPace]
          await waitForReplay(animate ? pace.betweenRolls : pace.reducedMotion)
        }
      }
      replay.pending.delete(player)
      replay.move = match.lastMoves[player - 1]
      await showOpponentResult(replay)
    }
  } finally {
    opponentReplay = undefined
    rolling = false
    recordOutcome()
    render()
  }
  if (document.activeElement !== $('turn-counter') && document.activeElement !== document.body) return
  focusAfterTurn()
}

function focusAfterTurn() {
  if (!$('next-round').hidden) $('next-round').focus()
  else if (!$('new-match').hidden) $('new-match').focus()
  else focusTurnAction()
}

async function showOpponentResult(replay) {
  if (!preferences.confirmOpponentTurn) {
    render()
    await waitForReplay(playPaces[preferences.playPace].result)
    return
  }
  const next = new Promise(resolve => { replay.advance = resolve })
  render()
  const continueButton = $('roll')
  const counter = $('turn-counter')
  if (document.activeElement === counter || document.activeElement === document.body) {
    continueButton.focus({ preventScroll: true })
  }
  await next
  delete replay.advance
  if (document.activeElement === continueButton) {
    counter.focus({ preventScroll: true })
  }
}

function waitForReplay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function focusTurnAction() {
  const control = [$('roll'), $('choose-category'), $('finish')].find(button => !button.hidden && !button.disabled)
  control?.focus({ preventScroll: true })
}

function status(game) {
  if (isMatchOver(match)) {
    const top = winners()
    if (top.length > 1) return t(top.includes(0) ? 'tie' : 'lost')
    return top[0] === 0 ? t('win') : t('loss', { name: playerName(top[0]) })
  }
  if (isRoundOver(match)) return t('gameOver')
  if (needsDeclaration(game)) return t('declare')
  if (game.turn.declared !== null) return t('declared', { category: t(game.turn.declared) })
  if (!game.turn.rolls) return t('rollHelp')
  if (game.turn.held.every(Boolean) && game.turn.rolls < 3) return t('allHeld')
  if (!canFinishTurn(game)) return t('beforeDeclared')
  return t(canRoll(game) ? 'selectScore' : 'selectOnly')
}

function render() {
  const game = match.players[0]
  const turn = game.turn
  const action = categoryAction(game)
  const replay = opponentReplay
  const matchOver = isMatchOver(match)
  const waitForTap = preferences.confirmOpponentTurn && Boolean(replay?.advance)
  const tableTurn = replay ? replay.turn : turn
  const players = replay ? match.players.map((player, index) => (
    replay.pending.has(index) ? replay.previous.players[index] : player
  )) : match.players
  const opponentMoves = replay ? match.players.slice(1).map((_, index) => (
    replay.pending.has(index + 1) ? replay.previous.lastMoves?.[index] : match.lastMoves[index]
  )) : match.lastMoves ?? []
  const moves = [lastHumanMove(), ...opponentMoves]
  const stage = match.pastRounds.length
  $('round-name').textContent = match.mode === 'full'
    ? `${t('full')} · ${t('round', { current: formatNumber(stage + 1), total: formatNumber(match.rules.length) })}`
    : t('single')
  const difficulty = t(preferences.options.difficulty)
  $('round-rule').textContent = `${t(rules.get(game.declarationAt))} · ${t('difficultySummary', { difficulty })}`
  const counter = tableTurn ? t('rolls', { current: formatNumber(tableTurn.rolls) }) : ''
  const label = replay ? [playerName(replay.player), counter].filter(Boolean).join(' · ') : counter
  if ($('turn-counter').textContent !== label) $('turn-counter').textContent = label
  const opponentResult = $('opponent-result')
  const result = replay?.move
  const resultLabel = result ? (result.score ? `${t(result.category)} · ${pointsText(result.score)}`
    : `${t('scratched')} · ${t(result.category)}`) : ''
  if (opponentResult.textContent !== resultLabel) opponentResult.textContent = resultLabel
  $('turn-status').textContent = replay ? (waitForTap ? t('tapToContinue') : '') : status(game)
  $('roll').toggleAttribute('data-continue', waitForTap)
  $('roll').hidden = !waitForTap && (!!replay || !turn || action === 'declareCategory' || turn.rolls >= 3)
  $('roll').firstElementChild.textContent = t(waitForTap ? 'continueTurn' : turn?.rolls ? 'reroll' : 'roll')
  $('roll').disabled = !waitForTap && (rolling || !canRoll(game))
  $('choose-category').hidden = !!replay || !action
  $('choose-category').disabled = rolling
  if (action) $('choose-category').textContent = t(action)
  $('finish').hidden = !!replay || !turn?.declared || !canFinishTurn(game)
  $('finish').disabled = rolling
  if (!$('finish').hidden) {
    $('finish').textContent = t('score', { points: categoryScore(game, turn.declared) })
  }
  $('next-round').hidden = !!replay || matchOver || !isRoundOver(match)
  $('new-match').hidden = !!replay || !matchOver
  renderSeats(players, moves, replay?.player ?? (turn ? 0 : null))
  renderDice(tableTurn, replay?.layout ?? match.diceLayout ?? initialDiceLayout)
  renderCard(players, moves)
  renderSeries(players)
  const unfinished = started && !matchOver
  updateNewGame({ label: t('newGame'), startLabel: t('repeat'), optionsLabel: t('options'), confirmStart: unfinished })
  renderUndoButtons(undoButtons, history, preferences.undo, rolling)
  updateFullscreen()
  GameVictory(!replay && matchOver && winners().length === 1 && winners()[0] === 0, t('win'), $('table'))
}

function renderDice(turn, layout) {
  const slots = turn?.dice.map((value, index) => ({
    value,
    selected: turn.held[index],
    disabled: turn.rolls >= 3,
  })) ?? []
  diceView.render(slots, { layout, busy: rolling })
}

function seatAvatar(index) {
  const avatar = withPlayerTurnIndicator(avatars.avatar(index), { minTouchTarget: true })
  avatar.classList.add('table-player-avatar')
  return avatar
}

function lastHumanMove() {
  if (match.lastHumanMove !== undefined) return match.lastHumanMove

  // Old saves only recorded computer moves. Recover a human result when undo still has its throw.
  const scores = match.players[0].scores
  if (CATEGORIES.every(category => scores[category] === null)) return null
  const previous = history.save().past.findLast(entry =>
    entry.pastRounds?.length === match.pastRounds.length && entry.players?.[0]?.turn?.rolls
    && CATEGORIES.some(category => entry.players[0].scores[category] !== scores[category]))
  if (!previous) return null
  const [category, ...others] = CATEGORIES.filter(key => previous.players[0].scores[key] !== scores[key])
  if (others.length || previous.players[0].scores[category] !== null || scores[category] === null) return null
  return { category, score: scores[category], dice: previous.players[0].turn.dice }
}

function renderSeats(players, moves, active) {
  const list = $('table-players')
  if (list.childElementCount !== players.length) {
    list.parentElement.dataset.playerCount = players.length
    list.replaceChildren(...seatsByPlayerCount[players.length].map((position, index) => {
      const seat = make('li')
      seat.dataset.seat = position
      const name = make('strong')
      const compact = make('span', undefined, 'table-player-name-short')
      compact.setAttribute('aria-hidden', 'true')
      name.append(make('span', undefined, 'table-player-name-full'), compact)
      seat.append(seatAvatar(index), name, make('bdi'), make('div', undefined, 'seat-result'))
      return seat
    }))
  }
  for (const [index, player] of players.entries()) {
    const seat = list.children[index]
    const [name, compact] = seat.children[1].children
    const points = seat.children[2]
    if (index === active) seat.setAttribute('aria-current', 'true')
    else seat.removeAttribute('aria-current')
    const label = playerName(index)
    const shortLabel = index && !preferences.names[index] ? t('computerShort', { n: formatNumber(index) }) : label
    const score = formatNumber(totalScore(player))
    if (name.textContent !== label) name.textContent = label
    if (compact.textContent !== shortLabel) compact.textContent = shortLabel
    if (points.textContent !== score) points.textContent = score
    renderSeatResult(seat.children[3], moves[index])
  }
}

function renderSeatResult(container, move) {
  container.hidden = !move
  if (!move) {
    container.replaceChildren()
    return
  }
  const category = t(move.category)
  const scratched = move.score === 0
  const values = scratched ? (move.dice ?? []) : scoringDice(move.dice, move.category)
  const dice = make('span', undefined, 'seat-result-dice')
  if (scratched) {
    const description = `${t('scratched')} · ${category}`
    const scratch = make('span', undefined, 'seat-result-scratch')
    scratch.setAttribute('role', 'img')
    scratch.setAttribute('aria-label', [description, ...values.map(formatNumber)].join(' · '))
    for (let index = 0; index < values.length; index += 3) {
      const row = make('span', undefined, 'seat-result-dice-row')
      row.append(...values.slice(index, index + 3).map(dieFace))
      dice.append(row)
    }
    if (values.length) scratch.append(dice)
    scratch.append(make('span', values.length ? category : description))
    container.replaceChildren(scratch)
    return
  }
  dice.append(...values.map(dieFace))
  dice.setAttribute('role', 'img')
  dice.setAttribute('aria-label', values.map(formatNumber).join(' · '))
  container.replaceChildren(dice, make('span', category))
}

function renderCard(players, moves) {
  const seats = scorecardSeats()
  const categories = CATEGORIES.map(id => ({
    id,
    cells: seats.map(index => {
      const points = players[index].scores[id]
      const recent = points !== null && moves[index]?.category === id
      return {
        text: points === null ? '—' : formatNumber(points),
        recent,
        accessibleLabel: recent ? t('lastRecordedScore', { score: pointsText(points) }) : undefined,
      }
    }),
  }))
  scorecard.update({ categories, totals: seats.map(index => formatNumber(totalScore(players[index]))) })
}

function renderSeries(players) {
  $('series').hidden = match.mode !== 'full'
  if ($('series').hidden) return
  const totals = matchTotals({ ...match, players })
  const standings = totals.map((score, index) => ({ index, score })).sort((a, b) => b.score - a.score)
  $('standings').replaceChildren(...standings.map(({ index, score }) => {
    const item = make('li', playerName(index))
    item.append(make('strong', formatNumber(score)))
    return item
  }))
}

function renderProgress() {
  const totals = { wins: 0, losses: 0, ties: 0 }
  const byDifficulty = Object.fromEntries(RESULT_DIFFICULTIES.map(level => [level, { ...totals }]))
  for (const result of Object.values(results)) {
    const outcome = typeof result === 'string' ? result : result?.outcome
    if (!OUTCOMES.includes(outcome)) continue
    const difficulty = RESULT_DIFFICULTIES.includes(result?.difficulty) ? result.difficulty : 'unknownDifficulty'
    byDifficulty[difficulty][outcome]++
    totals[outcome]++
  }
  const levels = RESULT_DIFFICULTIES.filter(level =>
    COMPUTER_DIFFICULTIES.includes(level) || OUTCOMES.some(outcome => byDifficulty[level][outcome] > 0))
  progressCard.configure({
    categoryLabel: t('progressLevel'),
    columns: OUTCOMES.map(outcome => ({ label: t(`${outcome}Short`), accessibleLabel: t(outcome) })),
    categories: levels.map(id => ({ id, label: t(id) })),
    totalLabel: t('total'),
    totalPosition: 'top',
  })
  progressCard.update({
    categories: levels.map(id => ({
      id,
      cells: OUTCOMES.map(outcome => ({ text: formatNumber(byDifficulty[id][outcome]) })),
    })),
    totals: OUTCOMES.map(outcome => formatNumber(totals[outcome])),
  })
  const progress = themeRewardProgress(results)
  const rewards = Object.keys(themeRewards)
  const next = rewards.find(id => !canSelectTheme(id, unlockedThemes))
  const rule = themeRewards[next]
  paintProgressOverview({
    language: preferences.language,
    primary: { kind: 'wins', count: totals.wins },
    rewards: {
      unlocked: rewards.filter(id => canSelectTheme(id, unlockedThemes)).length,
      total: rewards.length,
      next: rule && {
        name: catalogue.name(next, preferences.language), count: progress[rule.metric], goal: rule.goal,
        detail: rule.metric === 'completed' ? GamesChestThemeGallery.completed : t('wins'),
      },
    },
  })
  renderProgressTrends()
}

function plotElement(tag, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  return element
}

function renderProgressTrends() {
  const trends = opponentTrends(results)
  const empty = trends.every(({ sampleSize }) => !sampleSize)
  const percent = new Intl.NumberFormat(preferences.language, { style: 'percent' })
  $('trend-help').textContent = t('trendHelp', { n: formatNumber(TREND_WINDOW) })
  $('trend-empty').hidden = !empty
  $('trend-levels').replaceChildren(...(empty ? [] : trends.map(({ difficulty, averages, sampleSize }) => {
    const level = make('section', undefined, 'trend-level')
    level.dataset.difficulty = difficulty
    const header = make('div', undefined, 'trend-heading')
    const name = make('h4', t(difficulty))
    header.append(name)
    level.append(header)
    if (!sampleSize) {
      header.append(make('p', t('trendNoGames'), 'trend-note'))
      return level
    }

    const latest = percent.format(averages.at(-1))
    header.append(make('bdi', latest, 'trend-value'))
    const plot = make('div', undefined, 'trend-plot')
    const axis = make('div', undefined, 'trend-axis')
    axis.setAttribute('aria-hidden', 'true')
    axis.append(...[1, .5, 0].map(value => make('bdi', percent.format(value))))
    const chart = plotElement('svg', {
      viewBox: '0 0 300 100',
      preserveAspectRatio: 'none',
      role: 'img',
      'aria-label': t('trendRange', { first: percent.format(averages[0]), last: latest }),
    })
    for (const y of [5, 50, 95]) {
      chart.append(plotElement('line', { x1: 0, x2: 300, y1: y, y2: y, class: 'trend-gridline' }))
    }
    const points = averages.map((average, index) => ({
      x: averages.length === 1 ? 150 : 5 + 290 * index / (averages.length - 1),
      y: 95 - 90 * average,
    }))
    if (points.length > 1) chart.append(plotElement('polyline', {
      points: points.map(({ x, y }) => `${x},${y}`).join(' '),
      class: 'trend-line',
    }))
    const { x, y } = points.at(-1)
    chart.append(plotElement('circle', { cx: x, cy: y, r: 3.5, class: 'trend-point' }))
    plot.append(axis, chart)
    level.append(plot, make('p', t('trendSample', { n: formatNumber(sampleSize) }), 'trend-note'))
    return level
  })))
}

function downloadBackup() {
  const status = $('backup-status')
  status.textContent = ''
  try {
    updateThemeUnlocks()
    const data = makeBackup(preferences, results, read(welcomePreference) === true, unlockedThemes)
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    const link = make('a')
    link.href = url
    link.download = 'poker-kosciany-kopia.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    status.textContent = t('saveError')
  }
}

async function prepareBackup(file) {
  if (!file) return
  const status = $('backup-status')
  status.textContent = ''
  try {
    if (file.size > GamesChestBackup.maxBytes) throw new RangeError()
    const imported = readBackup(await file.text())
    if (!$('settings').open || backupDialog.open) return
    pendingBackup = imported
    const count = Object.keys(imported.results).length
    $('backup-preview').textContent = t('backupPreview', { count: formatNumber(count) })
    const error = $('backup-error')
    error.textContent = ''
    error.hidden = true
    openBackupConfirmation({ opener: $('backup-import'), heading: t('backupImport'), closeLabel: t('close') })
  } catch (error) {
    status.textContent = t(({ game: 'backupGame', version: 'backupVersion' })[error.code] ?? 'backupError')
  }
}

function applyBackup() {
  const imported = pendingBackup
  if (!imported) return false
  const nextResults = combineResults(combineResults(read(resultKey) ?? {}, results), imported.results)
  const nextUnlocked = earnedThemes(themeRewardProgress(nextResults), [
    ...unlockedThemes, ...savedUnlocks(), ...imported.unlockedThemes,
  ])
  const nextPreferences = {
    ...imported.preferences,
    theme: canSelectTheme(imported.preferences.theme, nextUnlocked) ? imported.preferences.theme : preferences.theme,
    playPace: imported.preferences.playPace ?? preferences.playPace,
    confirmOpponentTurn: imported.preferences.confirmOpponentTurn ?? preferences.confirmOpponentTurn,
    scoreTotalOnTop: imported.preferences.scoreTotalOnTop ?? preferences.scoreTotalOnTop,
    scorecardTurnOrder: imported.preferences.scorecardTurnOrder ?? preferences.scorecardTurnOrder,
    suggestCategories: imported.preferences.suggestCategories ?? preferences.suggestCategories,
    avatarsLocked: imported.preferences.avatarsLocked ?? preferences.avatarsLocked,
    names: imported.preferences.names ?? preferences.names,
    options: {
      ...imported.preferences.options,
      difficulty: imported.preferences.options.difficulty ?? preferences.options.difficulty,
      starterOrder: imported.preferences.options.starterOrder ?? preferences.options.starterOrder,
    },
  }
  const updates = [[prefsKey, nextPreferences], [resultKey, nextResults], [unlockKey, nextUnlocked], [welcomePreference, imported.hideWelcome]]
  const attempted = []
  try {
    for (const [key, value] of updates) {
      const previous = localStorage.getItem(key)
      localStorage.setItem(key, JSON.stringify(value))
      attempted.push([key, previous])
    }
  } catch {
    for (const [key, previous] of attempted.reverse()) {
      try {
        if (previous === null) localStorage.removeItem(key)
        else localStorage.setItem(key, previous)
      } catch {}
    }
    const error = $('backup-error')
    error.hidden = false
    error.textContent = t('saveError')
    return false
  }
  Object.assign(preferences, nextPreferences)
  results = nextResults
  unlockedThemes = nextUnlocked
  refreshAppearance()
  render()
  $('backup-status').textContent = t('backupDone')
  return true
}

function updateFullscreen() {
  const active = document.fullscreenElement === page || expandedPage
  gamePage.setFullscreen(active)
  const fullscreen = $('fullscreen')
  const label = t(active ? 'exitFullscreen' : 'fullscreen')
  fullscreen.setAttribute('aria-pressed', String(active))
  accessible(fullscreen, label)
  fullscreen.querySelector('[data-gc-toolbar-label]').textContent = label
  updateToolbar()
  updateFullscreenScorecard(active)
}

function rollingIndices(held) {
  return held.flatMap((selected, index) => selected ? [] : [index])
}

async function playRoll() {
  const game = match.players[0]
  if (rolling || !canRoll(game)) return
  const next = withHuman(match, rollDice)
  const previous = game.turn.rolls ? match.diceLayout ?? initialDiceLayout : initialDiceLayout
  const { held } = game.turn
  const diceLayout = scatterDice(previous, held)
  rolling = diceView.canAnimate()
  change({ ...next, diceLayout }, { action: true })
  if (rolling) {
    await diceView.animate(rollingIndices(held), diceLayout, playPaces[preferences.playPace].speed)
    rolling = false
    render()
  }
  if (document.querySelector('dialog[open]')) return
  focusTurnAction()
}

$('mode-field').addEventListener('change', refreshModeForm)
newGameForm.addEventListener('submit', event => {
  event.preventDefault()
  if (rolling) return
  const option = newGameFields.declaration.value
  const options = configureNewGame ? {
    mode: newGameFields.mode.value,
    declarationAt: option === 'none' ? null : Number(option),
    opponents: Number(newGameFields.opponents.value),
    difficulty: preferences.options.difficulty,
    starterOrder: newGameFields.starterOrder.value,
  } : preferences.options
  $('new-game').addEventListener('close', () => startMatch(options), { once: true })
  $('new-game').close()
})
$('roll').addEventListener('click', () => {
  if (opponentReplay?.advance) opponentReplay.advance()
  else playRoll()
})
$('table').addEventListener('click', event => {
  const roll = $('roll')
  if (roll.hidden || roll.disabled || event.defaultPrevented || event.target.closest('button, a')) return
  roll.click()
})
$('choose-category').addEventListener('click', openCategoryPicker)
$('category-form').addEventListener('change', event => {
  const category = event.target.value
  const game = match.players[0]
  $('category-selection').textContent = needsDeclaration(game) ? t(category) : categoryScore(game, category)
  $('confirm-category').disabled = false
})
$('category-form').addEventListener('submit', event => {
  event.preventDefault()
  chooseCategory(new FormData(event.currentTarget).get('category'))
})
$('finish').addEventListener('click', () => scoreTurn())
$('next-round').addEventListener('click', () => {
  if (rolling) return
  playOpeningTurns(nextRound(match), true)
})
$('new-match').addEventListener('click', event => {
  if (event.currentTarget.hidden) return
  startNewGame(event.currentTarget)
  focusTurnAction()
})
$('language').addEventListener('change', event => setPreference('language', event.target.value))
$('large-text').addEventListener('change', event => setPreference('large', event.target.checked))
$('contrast').addEventListener('click', () => setPreference('contrast', !preferences.contrast))
$('undo-enabled').addEventListener('change', event => setPreference('undo', event.target.checked))
$('computer-difficulty').addEventListener('change', event => {
  setPreference('options', { ...preferences.options, difficulty: event.target.value })
})
$('play-pace').addEventListener('change', event => setPreference('playPace', event.target.value))
$('confirm-opponent-turn').addEventListener('change', event => setPreference('confirmOpponentTurn', event.target.checked))
$('score-total-on-top').addEventListener('change', event => setPreference('scoreTotalOnTop', event.target.checked))
$('scorecard-turn-order').addEventListener('change', event => setPreference('scorecardTurnOrder', event.target.checked))
$('suggest-categories').addEventListener('change', event => setPreference('suggestCategories', event.target.checked))
$('scorecard-toggle').addEventListener('click', () => {
  const layout = $('game').dataset.fullscreenLayout
  if (layout) {
    fullscreenScorecardExpanded = !fullscreenScorecardExpanded
  } else {
    scorecardExpanded = !scorecardExpanded
    write(scorecardCollapsedKey, !scorecardExpanded)
  }
  updateFullscreen()
  if (layout === 'portrait' && fullscreenScorecardExpanded) $('scores-panel').scrollIntoView({ block: 'start' })
})
$('avatars-locked').addEventListener('change', event => {
  if (savePlayerPreferences({ avatarsLocked: event.target.checked })) updateAppearance()
  else event.target.checked = preferences.avatarsLocked
})
$('undo').addEventListener('click', () => restoreHistory('undo'))
$('redo').addEventListener('click', () => restoreHistory('redo'))
$('backup-export').addEventListener('click', downloadBackup)
$('backup-import').addEventListener('click', () => $('backup-file').click())
$('backup-file').addEventListener('change', event => {
  const file = event.target.files[0]
  event.target.value = ''
  prepareBackup(file)
})
backupDialog.addEventListener('close', () => {
  if (!backupDialog.open) pendingBackup = undefined
})
document.addEventListener('gc-welcome-close', () => {
  if (!$('settings').open) focusTurnAction()
})
$('fullscreen').addEventListener('click', async () => {
  if (document.fullscreenElement === page) await document.exitFullscreen()
  else if (expandedPage) expandedPage = false
  else if (document.fullscreenEnabled && !matchMedia('(display-mode: standalone)').matches) {
    try { await page.requestFullscreen() } catch { expandedPage = true }
  } else expandedPage = true
  updateFullscreen()
})
document.addEventListener('fullscreenchange', updateFullscreen)
portraitFullscreen.addEventListener('change', updateFullscreen)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && expandedPage) {
    expandedPage = false
    updateFullscreen()
  }
})

updateThemeUnlocks()
refreshAppearance()
recordOutcome()
render()

document.addEventListener('DOMContentLoaded', () => {
  GamesChestWelcome.mount({
    game: 'dice-poker',
    destination: $('welcome-entry'),
    getContent: language => translate(language, 'welcome'),
  })
})

if (window === window.top && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined)
}
