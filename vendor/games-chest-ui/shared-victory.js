(() => {
  const trophy = `<svg viewBox="0 0 144 128" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="victory-cup" x2="1" y2=".32">
        <stop stop-color="#a6601e"/><stop offset=".22" stop-color="#f4c368"/>
        <stop offset=".40" stop-color="#ffedb2"/><stop offset=".67" stop-color="#e1a343"/>
        <stop offset="1" stop-color="#9c541b"/>
      </linearGradient>
      <linearGradient id="victory-rim" x2="0" y2="1">
        <stop stop-color="#fff4c9"/><stop offset=".50" stop-color="#eabb61"/>
        <stop offset="1" stop-color="#ad671f"/>
      </linearGradient>
      <linearGradient id="victory-base" x2="0" y2="1">
        <stop stop-color="#5b3927"/><stop offset="1" stop-color="#291b18"/>
      </linearGradient>
    </defs>
    <ellipse cx="72" cy="120" rx="41" ry="4" fill="#21150e" opacity=".26"/>
    <path d="M35 28H16c0 25 12 38 32 40m61-40h19c0 25-12 38-32 40" fill="none" stroke="#894512" stroke-width="10" stroke-linecap="round"/>
    <path d="M35 27H16c0 25 12 38 32 40m61-40h19c0 25-12 38-32 40" fill="none" stroke="url(#victory-rim)" stroke-width="6" stroke-linecap="round"/>
    <path d="M65 76h14v9c0 8 6 13 16 15v5H49v-5c10-2 16-7 16-15Z" fill="url(#victory-cup)" stroke="#8e4a17" stroke-width="1.5"/>
    <path d="M33 16h78l-3 23c-3 28-17 42-36 42S39 67 36 39Z" fill="url(#victory-cup)" stroke="#8e4a17" stroke-width="1.5"/>
    <path d="M44 29c1 16 4 25 9 32" fill="none" stroke="#fff3c4" stroke-linecap="round" stroke-width="3" opacity=".6"/>
    <rect x="30" y="12" width="84" height="8" rx="4" fill="url(#victory-rim)" stroke="#9c581a" stroke-width="1.25"/>
    <path d="m72 29 5 11 12 1.4-9 8.3 2.4 12.1L72 56l-10.4 5.8L64 49.7l-9-8.3L67 40Z" fill="#fff0b4" stroke="#9f5d21" stroke-width="1.5" stroke-linejoin="round"/>
    <rect x="41" y="102" width="62" height="16" rx="3" fill="url(#victory-base)" stroke="#26150d" stroke-width="1.5"/>
    <rect x="58" y="106" width="28" height="8" rx="2" fill="url(#victory-rim)"/>
    <path d="M41 103h62" stroke="#e9b766" stroke-width="2"/>
  </svg>`;
  let wasWon = false;
  let timer;
  let overlay;
  let positioning;

  window.GameVictory = (won, title, table) => {
    if (won === wasWon) return;
    wasWon = won;
    clearTimeout(timer);
    positioning?.abort();
    overlay?.remove();
    if (!won) return;

    overlay = document.createElement('div');
    overlay.className = 'shared-victory';
    const caption = document.createElement('div');
    caption.className = 'shared-victory-caption';
    caption.setAttribute('role', 'status');
    const label = document.createElement('strong');
    label.textContent = title;
    caption.innerHTML = trophy;
    caption.append(label);
    overlay.append(caption);
    const colors = ['#d44758', '#f8c94d', '#2979bc', '#3c9668', '#9d62c1'];
    const count = 32;
    for (let index = 0; index < count; index++) {
      const piece = document.createElement('i');
      const angle = index * Math.PI * 2 / count;
      const distance = 95 + (index % 4) * 24;
      piece.setAttribute('aria-hidden', 'true');
      piece.style.setProperty('--x', Math.cos(angle) * distance + 'px');
      piece.style.setProperty('--y', Math.sin(angle) * distance + 'px');
      piece.style.setProperty('--spin', (index * 47 % 360) + 'deg');
      piece.style.backgroundColor = colors[index % colors.length];
      overlay.append(piece);
    }
    function place() {
      const container = document.fullscreenElement ?? document.body;
      if (overlay.parentElement !== container) container.append(overlay);
      const bounds = table?.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = document.documentElement.clientHeight;
      const center = bounds?.width > 0 && bounds.height > 0;
      const halfWidth = Math.min(caption.offsetWidth / 2, width / 2);
      const halfHeight = Math.min(caption.offsetHeight / 2, height / 2);
      const left = center ? bounds.left + bounds.width / 2 : width / 2;
      const top = center ? bounds.top + bounds.height / 2 : height / 2;
      overlay.style.setProperty('--victory-left', Math.max(halfWidth, Math.min(width - halfWidth, left)) + 'px');
      overlay.style.setProperty('--victory-top', Math.max(halfHeight, Math.min(height - halfHeight, top)) + 'px');
    }
    positioning = new AbortController();
    const { signal } = positioning;
    window.addEventListener('scroll', place, { capture: true, passive: true, signal });
    window.addEventListener('resize', place, { signal });
    document.addEventListener('fullscreenchange', place, { signal });
    place();
    timer = setTimeout(() => {
      positioning.abort();
      overlay.remove();
    }, 4800);
  };
})();
