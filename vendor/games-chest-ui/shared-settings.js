const copy = {
  pl: ['Ustawienia', 'Zamknij', 'Cofnij i Przywróć', 'Działa od razu', 'Informacje o opcji', 'Konfiguracja i postępy', 'Eksportuj kopię', 'Importuj kopię', 'Nie udało się zapisać ustawień.'],
  en: ['Settings', 'Close', 'Undo and Redo', 'Applies immediately', 'About this setting', 'Configuration and progress', 'Export backup', 'Import backup', 'Could not save your settings.'],
  de: ['Einstellungen', 'Schließen', 'Rückgängig und Wiederholen', 'Gilt sofort', 'Info zur Einstellung', 'Konfiguration und Fortschritt', 'Sicherung exportieren', 'Sicherung importieren', 'Einstellungen konnten nicht gespeichert werden.'],
  es: ['Ajustes', 'Cerrar', 'Deshacer y rehacer', 'Se aplica al instante', 'Información de la opción', 'Configuración y progreso', 'Exportar copia', 'Importar copia', 'No se pudieron guardar los ajustes.'],
  fr: ['Paramètres', 'Fermer', 'Annuler et rétablir', 'S’applique immédiatement', 'À propos de ce réglage', 'Configuration et progression', 'Exporter une copie', 'Importer une copie', 'Impossible d’enregistrer les paramètres.'],
  it: ['Impostazioni', 'Chiudi', 'Annulla e ripristina', 'Si applica subito', 'Informazioni sull’opzione', 'Configurazione e progressi', 'Esporta copia', 'Importa copia', 'Impossibile salvare le impostazioni.'],
  uk: ['Налаштування', 'Закрити', 'Скасування й повтор ходу', 'Діє відразу', 'Про це налаштування', 'Конфігурація та прогрес', 'Експортувати копію', 'Імпортувати копію', 'Не вдалося зберегти налаштування.'],
  ar: ['الإعدادات', 'إغلاق', 'التراجع والإعادة', 'يُطبّق فورًا', 'حول هذا الإعداد', 'الإعدادات والتقدم', 'تصدير نسخة احتياطية', 'استيراد نسخة احتياطية', 'تعذّر حفظ الإعدادات.'],
  hi: ['सेटिंग', 'बंद करें', 'चाल वापस लें और फिर करें', 'तुरंत लागू होता है', 'इस सेटिंग के बारे में', 'कॉन्फ़िगरेशन और प्रगति', 'बैकअप निर्यात करें', 'बैकअप आयात करें', 'सेटिंग सहेजी नहीं जा सकीं।'],
  'zh-Hans': ['设置', '关闭', '撤销与重做', '立即生效', '关于此设置', '配置与进度', '导出备份', '导入备份', '无法保存设置。']
};

export function bindSettingsDialog(dialog, opener, {
  restoreFocus = () => opener.focus({ preventScroll: true }), bindInfo = true
} = {}) {
  dialog.querySelector('.settings-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', restoreFocus);
  if (bindInfo) bindSettingsInfo(dialog);
}

export function bindSettingsInfo(container) {
  const collapse = [];
  container.querySelectorAll('.setting-info').forEach(button => {
    const description = container.ownerDocument.getElementById(button.getAttribute('aria-controls'));
    if (!description) return;
    const setExpanded = expanded => {
      description.hidden = !expanded;
      button.setAttribute('aria-expanded', String(expanded));
    };
    button.addEventListener('click', () => setExpanded(description.hidden));
    collapse.push(() => setExpanded(false));
  });
  return () => collapse.forEach(reset => reset());
}

function fitSettingsSelects(dialog, body) {
  const fields = [...body.querySelectorAll('.setting-item > .setting-select')].map(wrapper => {
    const row = wrapper.previousElementSibling;
    return {
      wrapper, row, select: wrapper.querySelector('select'),
      caption: row.querySelector('.setting-caption'), info: row.querySelector('.setting-info')
    };
  });
  if (!fields.length) return () => {};

  const document = dialog.ownerDocument;
  const view = document.defaultView;
  const ruler = document.createElement('span');
  ruler.setAttribute('aria-hidden', 'true');
  Object.assign(ruler.style, {
    position: 'absolute', visibility: 'hidden', pointerEvents: 'none',
    insetInlineStart: '0', insetBlockStart: '0'
  });
  dialog.append(ruler);

  function measure(text, style, maxWidth) {
    ruler.style.font = style.font;
    ruler.style.lineHeight = style.lineHeight;
    ruler.style.letterSpacing = style.letterSpacing;
    ruler.style.textTransform = style.textTransform;
    ruler.style.inlineSize = maxWidth === undefined ? 'max-content' : `${maxWidth}px`;
    ruler.style.whiteSpace = maxWidth === undefined ? 'nowrap' : 'normal';
    ruler.style.overflowWrap = style.overflowWrap;
    ruler.textContent = text.trim();
    return ruler.getBoundingClientRect();
  }

  function fitsLabel(caption, available) {
    if (available <= 0) return false;
    const lines = caption.children.length ? [...caption.children] : [caption];
    return lines.every(line => {
      const style = view.getComputedStyle(line);
      const maxLines = line.classList.contains('setting-timing') ? 1 : 2;
      const { height } = measure(line.textContent, style, available);
      return ruler.scrollWidth <= Math.ceil(available) &&
        height <= maxLines * Number.parseFloat(style.lineHeight) + 0.5;
    });
  }

  let pending = false;
  function refresh() {
    if (!dialog.open || pending) return;
    pending = true;
    view.requestAnimationFrame(() => {
      pending = false;
      if (!dialog.open) return;
      for (const { wrapper, row, select, caption, info } of fields) {
        const style = view.getComputedStyle(select);
        const horizontalSpace = Number.parseFloat(style.paddingInlineStart) + Number.parseFloat(style.paddingInlineEnd) +
          Number.parseFloat(style.borderInlineStartWidth) + Number.parseFloat(style.borderInlineEndWidth);
        const option = select.selectedOptions[0];
        const controlWidth = Math.max(44, Math.ceil(measure(option?.label ?? '', style).width + horizontalSpace));
        const gap = Number.parseFloat(view.getComputedStyle(row).columnGap);
        const labelSpace = row.clientWidth - controlWidth - (info ? info.offsetWidth + 2 * gap : gap);
        const inline = fitsLabel(caption, labelSpace);
        const wasInline = wrapper.parentElement === row;
        if (inline) wrapper.style.setProperty('--gc-settings-select-width', `${controlWidth}px`);
        if (inline === wasInline) continue;

        const focused = document.activeElement === select;
        if (inline) row.insertBefore(wrapper, info);
        else row.after(wrapper);
        if (focused) select.focus({ preventScroll: true });
      }
      ruler.textContent = '';
    });
  }

  new view.ResizeObserver(refresh).observe(body);
  document.fonts?.addEventListener('loadingdone', refresh);
  for (const { select } of fields) select.addEventListener('change', refresh);
  return refresh;
}

export function mountSettingsDialog(dialog, {
  opener, onOpen, restoreFocus = () => opener.focus({ preventScroll: true }),
  bindInfo = true, undoRedo, backupScope, sharedWindow = false
}) {
  const body = dialog.querySelector('.settings-body');
  const undo = body.querySelector('[data-gc-settings-undo]');
  const backupSection = body.querySelector('[data-gc-settings-backup]');
  const retry = body.querySelector('[data-gc-settings-retry]');
  const existingError = body.querySelector('.settings-save-error');
  const saveError = existingError ?? dialog.ownerDocument.createElement(retry ? 'div' : 'p');
  let saveErrorMessage = existingError?.querySelector('[data-gc-settings-error-text]');
  if (!existingError) {
    saveErrorMessage = retry ? dialog.ownerDocument.createElement('p') : saveError;
    saveError.className = 'settings-save-error';
    saveErrorMessage.setAttribute('role', 'alert');
    saveError.hidden = true;
    if (retry) saveError.append(saveErrorMessage, retry);
    body.prepend(saveError);
  }

  if (undo && !undo.querySelector('input[type="checkbox"]')) {
    undo.classList.add('setting-item');
    undo.innerHTML = `<div class="setting-row">
      <label for="undo-redo"><input id="undo-redo" type="checkbox">
        <span class="setting-caption"><span data-gc-settings-undo-label></span><small class="setting-timing"></small></span>
      </label>
      <button type="button" class="setting-info gc-dialog-button" aria-controls="undo-redo-note" aria-expanded="false">ⓘ</button>
    </div>
    <p id="undo-redo-note" class="setting-description" hidden></p>`;
  }
  const undoInput = undo?.querySelector('input[type="checkbox"]');
  if (undoInput && undoRedo?.write) undoInput.addEventListener('change', event => undoRedo.write(event.target.checked));

  let backup;
  if (backupSection) {
    backupSection.classList.add('settings-section');
    if (!backupSection.querySelector('input[type="file"]')) {
      backupSection.setAttribute('aria-labelledby', 'backup-title');
      backupSection.innerHTML = `<h3 id="backup-title" data-gc-settings-backup-title></h3>
    <p class="settings-file-scope"></p>
    <div class="settings-backup-actions">
      <button id="export-preferences" type="button" class="gc-dialog-button" data-gc-settings-export></button>
      <button id="import-preferences" type="button" class="gc-dialog-button" data-gc-settings-import></button>
    </div>
    <input id="preferences-file" type="file" accept=".json,application/json" hidden>
    <p id="preferences-status" role="status"></p>`;
    }
    backup = {
      exportButton: backupSection.querySelector('[data-gc-settings-export]'),
      importButton: backupSection.querySelector('[data-gc-settings-import]'),
      file: backupSection.querySelector('input[type="file"]'),
      status: backupSection.querySelector('[role="status"]')
    };
  }

  const refreshSelects = fitSettingsSelects(dialog, body);
  const header = dialog.querySelector('.settings-header');
  const heading = sharedWindow ? header.querySelector(':scope > h2') : dialog.querySelector('.settings-heading h2');
  let closeButton;
  if (sharedWindow) {
    closeButton = GamesChestDialogWindow.bind(dialog, { header, accentHeader: true, restoreFocus });
    closeButton.autofocus = true;
    body.classList.add('gc-dialog-window__body');
    const summary = header.querySelector(':scope > .settings-summary') ?? body.querySelector(':scope > .settings-summary');
    if (summary) body.prepend(summary);
    if (bindInfo) bindSettingsInfo(dialog);
  } else {
    closeButton = dialog.querySelector('.settings-close');
    bindSettingsDialog(dialog, opener, { restoreFocus, bindInfo });
  }
  opener.addEventListener('click', () => {
    if (dialog.open) return;
    if (!existingError) saveError.hidden = true;
    onOpen?.();
    dialog.showModal();
    refreshSelects();
  });

  return {
    backup,
    render(language) {
      const [title, close, undoLabel, timing, info, backupTitle, exportLabel, importLabel, error] = copy[language] ?? copy.en;
      if (heading.textContent !== title) heading.textContent = title;
      closeButton.setAttribute('aria-label', close);
      opener.setAttribute('aria-label', title);
      if (saveErrorMessage && saveErrorMessage.textContent !== error) saveErrorMessage.textContent = error;
      if (undoInput) {
        if (undoRedo?.read) undoInput.checked = undoRedo.read();
        const label = undo.querySelector('[data-gc-settings-undo-label]');
        if (label && label.textContent !== undoLabel) label.textContent = undoLabel;
        if (undoRedo?.description) {
          const button = undo.querySelector('.setting-info');
          const note = dialog.ownerDocument.getElementById(button.getAttribute('aria-controls'));
          undo.querySelector('.setting-timing').textContent = timing;
          button.setAttribute('aria-label', info);
          note.textContent = undoRedo.description(language);
        }
      }
      if (backup) {
        backupSection.querySelector('[data-gc-settings-backup-title]').textContent = backupTitle;
        if (backupScope) backupSection.querySelector('.settings-file-scope').textContent = backupScope(language);
        backup.exportButton.textContent = exportLabel;
        backup.importButton.textContent = importLabel;
      }
      refreshSelects();
      return title;
    },
    showSaveResult(saved, { scroll = true } = {}) {
      saveError.hidden = saved;
      if (!saved && scroll) saveError.scrollIntoView({ block: 'nearest' });
    }
  };
}
