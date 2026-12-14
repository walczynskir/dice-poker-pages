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
      const actions = [...footer.children];
      if (actions.length > 1 && actions.every(element => element.matches('button')) &&
          !footer.hasAttribute('data-gc-dialog-custom-actions')) {
        const group = doc.createElement('div');
        group.className = 'gc-dialog-window__actions';
        group.append(...actions);
        footer.append(group);
      }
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

  function mountConfirmation(dialog, {
    restoreFocus = opener => opener?.focus({ preventScroll: true }),
    beforeConfirm,
  } = {}) {
    const description = dialog.querySelector('[data-gc-confirmation-description]');
    const cancel = dialog.querySelector('[data-gc-confirmation-cancel]');
    const accept = dialog.querySelector('[data-gc-confirmation-accept]');
    let opener;
    const view = mount(dialog, {
      accentHeader: true,
      restoreFocus() {
        const source = opener;
        opener = undefined;
        requestAnimationFrame(() => {
          if (!dialog.open) restoreFocus(source);
        });
      },
    });
    dialog.setAttribute('data-gc-confirmation', '');
    dialog.setAttribute('aria-describedby', description.id);
    view.close.autofocus = false;
    cancel.autofocus = true;
    cancel.addEventListener('click', () => dialog.close());
    accept.addEventListener('click', () => {
      if (beforeConfirm?.() !== false) dialog.close('confirm');
    });

    return ({ opener: source, heading, closeLabel }) => {
      if (dialog.open) return;
      opener = source;
      dialog.returnValue = '';
      view.render({ heading, closeLabel });
      view.open();
    };
  }

  globalThis.GamesChestDialogWindow = Object.freeze({ bind, mount, mountConfirmation });
})();
