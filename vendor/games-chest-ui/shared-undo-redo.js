// A checkpoint represents the complete game state before a confirmed player action.
export function createUndoHistory(saved, limit = 40) {
  const readStack = entries => Array.isArray(entries) ? entries.slice(-limit) : [];
  const past = readStack(saved?.past);
  const future = readStack(saved?.future);

  function move(from, to, current) {
    if (!from.length) return undefined;
    to.push(current);
    return from.pop();
  }

  return {
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    remember(previous) {
      past.push(previous);
      if (past.length > limit) past.shift();
      future.length = 0;
    },
    undo(current) { return move(past, future, current); },
    redo(current) { return move(future, past, current); },
    clear() { past.length = future.length = 0; },
    save() { return { past: past.slice(), future: future.slice() }; },
  };
}

export function renderUndoButtons(buttons, history, enabled, locked = false) {
  for (const [button, available] of [[buttons.undo, history.canUndo], [buttons.redo, history.canRedo]]) {
    button.hidden = !enabled;
    button.disabled = !enabled || locked || !available;
  }
}

const languages = ["pl","en","de","es","fr","it","uk","ar","hi","zh-Hans"];
const copy = {
  "undo": ["Cofnij","Undo","Rückgängig","Deshacer","Annuler le coup","Annulla mossa","Скасувати хід","تراجع","चाल वापस लें","撤销"],
  "redo": ["Przywróć","Redo","Wiederholen","Rehacer","Rétablir le coup","Ripristina mossa","Повторити хід","إعادة","चाल फिर करें","重做"],
  "undoRedo": ["Cofnij i Przywróć","Undo and Redo","Rückgängig und Wiederholen","Deshacer y rehacer","Annuler et rétablir","Annulla e ripristina","Скасування й повтор ходу","التراجع والإعادة","चाल वापस लें और फिर करें","撤销与重做"],
  "helpUndo": ["Cofnij swój ostatni ruch i kolejne ruchy komputerowych przeciwników. „Przywróć” odtwarza cofnięte ruchy. Historia obejmuje do 40 akcji bieżącej partii.","Undo your last action and any computer moves that followed. Redo restores the moves you undid. History holds up to 40 actions from the current match.","Mache deine letzte Aktion und die anschließenden Computerzüge rückgängig. Wiederholen stellt sie wieder her. Bis zu 40 Aktionen dieser Partie werden gespeichert.","Deshaz tu última acción y las jugadas posteriores del ordenador. Rehacer las restaura. El historial conserva hasta 40 acciones de esta partida.","Annulez votre dernière action et les coups suivants des adversaires virtuels. « Rétablir » rejoue les coups annulés. L’historique conserve jusqu’à 40 actions de cette partie.","Annulla l’ultima azione e le mosse successive del computer. Ripristina le recupera. La cronologia conserva fino a 40 azioni della partita.","Скасуйте свою останню дію та наступні ходи комп’ютера. Повтор відновлює їх. Історія містить до 40 дій у поточній партії.","تراجع عن آخر إجراء لك وعن حركات الحاسوب التي تلته. تعيدها ميزة الإعادة. يحتفظ السجل بما يصل إلى 40 إجراء في المباراة الحالية.","अपनी पिछली कार्रवाई और उसके बाद की कंप्यूटर चालें वापस लें। दोहराएँ से वे बहाल होती हैं। मौजूदा मैच की अधिकतम 40 कार्रवाइयाँ दर्ज रहती हैं।","撤销上次操作及紧随其后的电脑行动。重做可恢复这些行动。历史最多保留本局的 40 次操作。"],
};

export function undoRedoText(key, language) {
  const text = Object.hasOwn(copy, key) ? copy[key] : undefined;
  return text?.[languages.indexOf(language)] ?? text?.[1];
}
