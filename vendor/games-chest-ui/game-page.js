export function mountGamePage(root, {
  header, progress, toolbar, board, footer, main = root.ownerDocument.createElement('main'),
}) {
  const part = (element, name) => {
    element?.setAttribute('data-gc-page-part', name);
    return element;
  };

  main.classList.add('gc-game-page__main');
  main.replaceChildren(...[part(progress, 'progress'), part(toolbar, 'toolbar'), part(board, 'board')].filter(Boolean));
  root.classList.add('gc-game-page');
  root.replaceChildren(...[part(header, 'header'), main, part(footer, 'footer')].filter(Boolean));

  return {
    setFullscreen(active) {
      root.toggleAttribute('data-gc-page-fullscreen', active);
    }
  };
}
