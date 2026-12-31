const release = "1.17.0"
const revision = "00ce00737e2bfbb3"
const files = [
  "app.mjs",
  "apple-touch-icon.png",
  "backup.mjs",
  "credits.html",
  "dice.svg",
  "favicon-16.png",
  "favicon-32.png",
  "favicon.svg",
  "game.css",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable.png",
  "index.html",
  "logo.svg",
  "manifest.webmanifest",
  "maskable.svg",
  "src/computer.mjs",
  "src/engine.mjs",
  "src/match.mjs",
  "src/progress.mjs",
  "src/scoring.mjs",
  "strings.mjs",
  "vendor/games-chest-ui/andromeda-portrait.webp",
  "vendor/games-chest-ui/avatars/LICENSE.txt",
  "vendor/games-chest-ui/avatars/artist.png",
  "vendor/games-chest-ui/avatars/astronaut.png",
  "vendor/games-chest-ui/avatars/detective.png",
  "vendor/games-chest-ui/avatars/dragon.png",
  "vendor/games-chest-ui/avatars/ninja.png",
  "vendor/games-chest-ui/avatars/portraits.jpg",
  "vendor/games-chest-ui/avatars/robot.png",
  "vendor/games-chest-ui/beach.webp",
  "vendor/games-chest-ui/chest-coin-obverse.png",
  "vendor/games-chest-ui/chest-coin-reverse.png",
  "vendor/games-chest-ui/chest-coin.svg",
  "vendor/games-chest-ui/chest-coins-game.js",
  "vendor/games-chest-ui/chest-coins-view.js",
  "vendor/games-chest-ui/chest-coins.css",
  "vendor/games-chest-ui/chest-coins.js",
  "vendor/games-chest-ui/classic-control-borders.css",
  "vendor/games-chest-ui/contrast-control.css",
  "vendor/games-chest-ui/copper-portrait.webp",
  "vendor/games-chest-ui/copper-table.webp",
  "vendor/games-chest-ui/credits-notices.js",
  "vendor/games-chest-ui/credits-page.css",
  "vendor/games-chest-ui/credits-page.js",
  "vendor/games-chest-ui/dialog-buttons.css",
  "vendor/games-chest-ui/dialog-window.css",
  "vendor/games-chest-ui/dialog-window.js",
  "vendor/games-chest-ui/dice-motion.mjs",
  "vendor/games-chest-ui/dice-table.css",
  "vendor/games-chest-ui/dice-view.mjs",
  "vendor/games-chest-ui/dice.css",
  "vendor/games-chest-ui/die-renderer.mjs",
  "vendor/games-chest-ui/game-header.css",
  "vendor/games-chest-ui/game-header.js",
  "vendor/games-chest-ui/game-install.js",
  "vendor/games-chest-ui/game-page.css",
  "vendor/games-chest-ui/game-page.js",
  "vendor/games-chest-ui/game-panel.css",
  "vendor/games-chest-ui/game-prompt.css",
  "vendor/games-chest-ui/game-toolbar.css",
  "vendor/games-chest-ui/game-toolbar.js",
  "vendor/games-chest-ui/game-update.css",
  "vendor/games-chest-ui/game-update.js",
  "vendor/games-chest-ui/games-chest-menu.css",
  "vendor/games-chest-ui/games-chest-menu.js",
  "vendor/games-chest-ui/games-chest/358-icon.png",
  "vendor/games-chest-ui/games-chest/358-v3.png",
  "vendor/games-chest-ui/games-chest/bisley-icon.png",
  "vendor/games-chest-ui/games-chest/bisley-v3.png",
  "vendor/games-chest-ui/games-chest/demon-icon.png",
  "vendor/games-chest-ui/games-chest/demon-v3.png",
  "vendor/games-chest-ui/games-chest/dice-poker-icon.svg",
  "vendor/games-chest-ui/games-chest/dice-poker-v3.png",
  "vendor/games-chest-ui/games-chest/domino-icon.png",
  "vendor/games-chest-ui/games-chest/domino-logo.svg",
  "vendor/games-chest-ui/games-chest/domino-v3.png",
  "vendor/games-chest-ui/games-chest/eight-aces-v3.png",
  "vendor/games-chest-ui/games-chest/eightaces-icon.png",
  "vendor/games-chest-ui/games-chest/farkle-icon-192.png",
  "vendor/games-chest-ui/games-chest/farkle-v3.png",
  "vendor/games-chest-ui/games-chest/fifteen-puzzle-koral.png",
  "vendor/games-chest-ui/games-chest/fifteen-puzzle-v3.png",
  "vendor/games-chest-ui/games-chest/flower-garden-icon.png",
  "vendor/games-chest-ui/games-chest/flower-garden-v3.png",
  "vendor/games-chest-ui/games-chest/fundament-v3.png",
  "vendor/games-chest-ui/games-chest/games.json",
  "vendor/games-chest-ui/games-chest/garibaldka-icon.png",
  "vendor/games-chest-ui/games-chest/garibaldka-v3.png",
  "vendor/games-chest-ui/games-chest/gomoku-icon.png",
  "vendor/games-chest-ui/games-chest/grand-solitaire-icon.png",
  "vendor/games-chest-ui/games-chest/grand-solitaire-v3.png",
  "vendor/games-chest-ui/games-chest/joker-solitaire-v3.png",
  "vendor/games-chest-ui/games-chest/kierki-icon.png",
  "vendor/games-chest-ui/games-chest/kierki-v3.png",
  "vendor/games-chest-ui/games-chest/king-albert-v3.png",
  "vendor/games-chest-ui/games-chest/klondike-icon.png",
  "vendor/games-chest-ui/games-chest/klondike-v3.png",
  "vendor/games-chest-ui/games-chest/metternich-v3.png",
  "vendor/games-chest-ui/games-chest/monte-carlo-icon.png",
  "vendor/games-chest-ui/games-chest/monte-carlo-v3.png",
  "vendor/games-chest-ui/games-chest/ninety-one-v3.png",
  "vendor/games-chest-ui/games-chest/pan-icon.png",
  "vendor/games-chest-ui/games-chest/pan-v3.png",
  "vendor/games-chest-ui/games-chest/peg-solitaire-icon.png",
  "vendor/games-chest-ui/games-chest/peg-solitaire-v3.png",
  "vendor/games-chest-ui/games-chest/piec-w-rzedzie-v3.png",
  "vendor/games-chest-ui/games-chest/sir-tommy-icon.png",
  "vendor/games-chest-ui/games-chest/sir-tommy-v3.png",
  "vendor/games-chest-ui/games-chest/sudoku-logo.svg",
  "vendor/games-chest-ui/games-chest/sudoku-v3.png",
  "vendor/games-chest-ui/games-chest/trojaczki-v3.png",
  "vendor/games-chest-ui/games-chest/trojlistki-v3.png",
  "vendor/games-chest-ui/games-chest/tysiac-icon.svg",
  "vendor/games-chest-ui/games-chest/tysiac-v3.png",
  "vendor/games-chest-ui/games-chest/wieczny-tulacz-v3.png",
  "vendor/games-chest-ui/garden.webp",
  "vendor/games-chest-ui/help-dialog.css",
  "vendor/games-chest-ui/help-dialog.js",
  "vendor/games-chest-ui/history-panel.css",
  "vendor/games-chest-ui/history-panel.js",
  "vendor/games-chest-ui/language-flags.png",
  "vendor/games-chest-ui/language-menu.js",
  "vendor/games-chest-ui/level-slider.css",
  "vendor/games-chest-ui/level-slider.js",
  "vendor/games-chest-ui/manifest.json",
  "vendor/games-chest-ui/new-game-button.css",
  "vendor/games-chest-ui/new-game-button.js",
  "vendor/games-chest-ui/new-game-dialog.css",
  "vendor/games-chest-ui/new-game-dialog.js",
  "vendor/games-chest-ui/orange-grove.webp",
  "vendor/games-chest-ui/player-avatar.css",
  "vendor/games-chest-ui/player-avatar.js",
  "vendor/games-chest-ui/player-seat.css",
  "vendor/games-chest-ui/player-seat.js",
  "vendor/games-chest-ui/player-setup.css",
  "vendor/games-chest-ui/player-setup.js",
  "vendor/games-chest-ui/progress-bar.css",
  "vendor/games-chest-ui/progress-overview.css",
  "vendor/games-chest-ui/progress-overview.js",
  "vendor/games-chest-ui/progress-summary.css",
  "vendor/games-chest-ui/pwa-identity.js",
  "vendor/games-chest-ui/pwa-manifest.js",
  "vendor/games-chest-ui/save-transfer.html",
  "vendor/games-chest-ui/scorecard.css",
  "vendor/games-chest-ui/scorecard.js",
  "vendor/games-chest-ui/settings-gear.svg",
  "vendor/games-chest-ui/shared-footer.css",
  "vendor/games-chest-ui/shared-footer.js",
  "vendor/games-chest-ui/shared-game.css",
  "vendor/games-chest-ui/shared-palettes.css",
  "vendor/games-chest-ui/shared-player-editor.css",
  "vendor/games-chest-ui/shared-player-editor.js",
  "vendor/games-chest-ui/shared-preferences.js",
  "vendor/games-chest-ui/shared-progress-backup.js",
  "vendor/games-chest-ui/shared-settings.css",
  "vendor/games-chest-ui/shared-settings.js",
  "vendor/games-chest-ui/shared-theme-components.css",
  "vendor/games-chest-ui/shared-theme-gallery.css",
  "vendor/games-chest-ui/shared-theme-gallery.js",
  "vendor/games-chest-ui/shared-undo-redo.css",
  "vendor/games-chest-ui/shared-undo-redo.js",
  "vendor/games-chest-ui/shared-victory.css",
  "vendor/games-chest-ui/shared-victory.js",
  "vendor/games-chest-ui/shared-welcome.css",
  "vendor/games-chest-ui/shared-welcome.js",
  "vendor/games-chest-ui/starry-sky.webp",
  "vendor/games-chest-ui/tropics.webp",
  "version.json"
]
const prefix = `dice-poker:${self.registration.scope}:`
const cacheName = `${prefix}${release}:${revision}`
const entry = new URL('index.html', self.registration.scope).href

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    // Finish downloading before writing. A failed transfer must not leave
    // partial entries that WebKit can reuse on a subsequent installation.
    const entries = await Promise.all(files.map(async file => {
      const request = new Request(new URL(file, self.registration.scope), { cache: 'reload' })
      const response = await fetch(request)
      if (!response.ok) throw new Error(`Could not cache ${file}`)
      // A cached redirect cannot be reused for navigation.
      const body = await response.arrayBuffer()
      return [request, new Response(body, {
        status: response.status, statusText: response.statusText, headers: response.headers,
      })]
    }))
    await Promise.all(entries.map(([request, asset]) => cache.put(request, asset)))
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('message', event => {
  if (event.data === 'game-update-activate') event.waitUntil(self.skipWaiting())
  if (event.data === 'game-update-version') event.ports[0]?.postMessage(release)
})

importScripts('./vendor/games-chest-ui/pwa-manifest.js')
const handleManifest = self.createGameManifestHandler(cacheName, files)

self.addEventListener('fetch', event => {
  if (handleManifest(event)) return
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return
  const url = new URL(event.request.url)
  if (url.pathname === new URL('version.json', self.registration.scope).pathname && url.search) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const saved = await cache.match(event.request, { ignoreSearch: true })
    if (saved) return saved
    if (event.request.mode === 'navigate' && url.pathname === new URL('./', entry).pathname) {
      return (await cache.match(entry)) ?? fetch(event.request)
    }
    return fetch(event.request)
  })())
})
