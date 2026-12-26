// The registration owns the download and the handover. Never replace the
// controller of a running game, including a hidden tab or a restored PWA.
(() => {
  const workers = navigator.serviceWorker;
  if (!workers || window !== window.top) return;

  let checking = false;
  async function check() {
    if (checking || navigator.onLine === false) return;
    checking = true;
    try {
      // Registration may happen after this script. Only wait in the background.
      const registration = await workers.ready;
      if (navigator.onLine === false || registration.installing || registration.waiting) return;
      await registration.update();
      // A successful installation waits until the last controlled client closes.
      // The next navigation then starts with one consistent, fully cached release.
    } catch {
      // Leave the active cache intact. Reconnect, resume or the timer retries.
    } finally {
      checking = false;
    }
  }

  window.addEventListener('online', check);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
  setInterval(check, 5 * 60 * 1000);
  check();
})();
