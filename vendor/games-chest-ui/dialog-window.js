/* Shared chrome for a native dialog. The caller supplies its content and actions. */
(() => {
  function bind(dialog, { header, accentHeader = false, closeValue = '', restoreFocus }) {
    const close = dialog.ownerDocument.createElement('button');
    close.className = 'gc-dialog-button gc-dialog-close';
    close.type = 'button';
    close.translate = false;
    dialog.classList.add('gc-dialog-window');
    header.classList.add('gc-dialog-window__header');
    header.toggleAttribute('data-gc-dialog-accent', accentHeader);
    header.append(close);
    close.addEventListener('click', () => dialog.close(closeValue));
    dialog.addEventListener('close', () => {
      if (!dialog.open) restoreFocus?.();
    });
    return close;
  }

  function mount(dialog, {
    accentHeader = false, showHeading = true, headingId = dialog.id + '-title', restoreFocus,
  } = {}) {
    const doc = dialog.ownerDocument;
    const header = doc.createElement('div');
    header.translate = false;
    const title = doc.createElement('h2');
    title.id = headingId;
    title.hidden = !showHeading;
    header.append(title);
    const close = bind(dialog, { header, accentHeader, restoreFocus });
    close.autofocus = true;

    const footer = dialog.querySelector(':scope > [data-gc-dialog-footer]');
    footer?.remove();
    const body = doc.createElement('div');
    body.className = 'gc-dialog-window__body';
    body.tabIndex = 0;
    body.setAttribute('role', 'region');
    body.append(...dialog.childNodes);
    dialog.replaceChildren(header, body);
    if (footer) {
      footer.classList.add('gc-dialog-window__footer');
      dialog.append(footer);
    }

    return {
      body,
      close,
      open() {
        dialog.showModal();
        body.scrollTop = 0;
      },
      render({ heading, closeLabel }) {
        title.textContent = heading;
        close.setAttribute('aria-label', closeLabel);
        for (const element of [dialog, body]) {
          if (showHeading) element.setAttribute('aria-labelledby', title.id);
          else {
            element.removeAttribute('aria-labelledby');
            element.setAttribute('aria-label', heading);
          }
        }
      },
    };
  }

  globalThis.GamesChestDialogWindow = Object.freeze({ bind, mount });
})();
