/* Games provide the translated help content and labels. */
(() => {
  function mount(dialog, { opener, restoreFocus = () => opener.focus({ preventScroll: true }) }) {
    const doc = dialog.ownerDocument;
    const header = doc.createElement('header');
    header.className = 'gc-help-dialog__header';
    header.translate = false;
    const title = doc.createElement('h2');
    title.id = dialog.id + '-title';
    const close = doc.createElement('button');
    close.className = 'gc-dialog-button gc-dialog-close';
    close.type = 'button';
    close.autofocus = true;
    header.append(title, close);

    const body = doc.createElement('div');
    body.className = 'gc-help-dialog__body';
    body.tabIndex = 0;
    body.setAttribute('role', 'region');
    body.setAttribute('aria-labelledby', title.id);
    body.append(...dialog.childNodes);
    dialog.replaceChildren(header, body);
    dialog.classList.add('gc-help-dialog');
    dialog.setAttribute('aria-labelledby', title.id);
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.setAttribute('aria-controls', dialog.id);

    opener.addEventListener('click', () => {
      dialog.showModal();
      body.scrollTop = 0;
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      if (!dialog.open) restoreFocus();
    });

    return function render({ heading, closeLabel }) {
      title.textContent = heading;
      close.setAttribute('aria-label', closeLabel);
    };
  }

  globalThis.GamesChestHelpDialog = Object.freeze({ mount });
})();
