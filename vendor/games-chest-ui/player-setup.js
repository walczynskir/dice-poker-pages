(() => {
  const labels = {
    pl: ['Liczba graczy', 'Razem z Tobą', 'Poziom komputera', 'Ten poziom obowiązuje wszystkich przeciwników do końca gry.'],
    en: ['Players', 'Including you', 'Computer difficulty', 'All opponents keep this level for the whole game.'],
    de: ['Spielerzahl', 'Mit dir', 'Spielstärke', 'Diese Stufe gilt für alle Gegner bis zum Spielende.'],
    es: ['Jugadores', 'Tú incluido', 'Nivel de la IA', 'Todos los rivales mantienen este nivel hasta el final de la partida.'],
    fr: ['Joueurs', 'Vous compris', 'Niveau de l’ordinateur', 'Tous les adversaires gardent ce niveau jusqu’à la fin de la partie.'],
    it: ['Giocatori', 'Te compreso', 'Livello del computer', 'Tutti gli avversari mantengono questo livello fino alla fine della partita.'],
    uk: ['Кількість гравців', 'Разом із вами', 'Рівень комп’ютера', 'Усі суперники зберігають цей рівень до кінця гри.'],
    ar: ['عدد اللاعبين', 'بمن فيهم أنت', 'مستوى الكمبيوتر', 'يبقى هذا المستوى لجميع الخصوم حتى نهاية اللعبة.'],
    hi: ['खिलाड़ियों की संख्या', 'आप सहित', 'कंप्यूटर का स्तर', 'खेल के अंत तक सभी प्रतिद्वंद्वियों का स्तर यही रहेगा।'],
    'zh-Hans': ['玩家人数', '包括你自己', '电脑难度', '所有对手在整场游戏中都保持该难度。']
  };

  function mount(root, { minPlayers = 2, maxPlayers, countId = 'player-count', difficultyId = 'difficulty' }) {
    if (!Number.isSafeInteger(minPlayers) || !Number.isSafeInteger(maxPlayers) || minPlayers < 2 || maxPlayers <= minPlayers) {
      throw new RangeError('Expected a range of at least two player counts, including the human player');
    }
    const doc = root.ownerDocument;
    const counts = doc.createElement('div');
    const difficulty = doc.createElement('div');
    root.classList.add('gc-player-setup');
    root.replaceChildren(counts, difficulty);
    const total = GamesChestLevelSlider.mount(counts, { id: countId, min: minPlayers });
    const skill = GamesChestLevelSlider.mount(difficulty, { id: difficultyId });

    function set({ players, difficulty, levels, language = doc.documentElement.lang, help, helpLabel }) {
      const locale = Object.hasOwn(labels, language) ? language : 'en';
      const [title, includesYou, level, explanation] = labels[locale];
      const format = new Intl.NumberFormat(locale);
      const caption = doc.createDocumentFragment();
      const hint = doc.createElement('small');
      hint.className = 'gc-player-setup__hint';
      hint.textContent = includesYou;
      caption.append(title, hint);
      total.set({
        label: caption, value: players,
        levels: Array.from({ length: maxPlayers - minPlayers + 1 }, (_, index) => {
          const value = minPlayers + index;
          return { value, label: format.format(value) };
        })
      });
      skill.set({ label: level, value: difficulty, levels, help: help ?? explanation, helpLabel });
    }
    return {
      set, countInput: total.input, difficultyInput: skill.input,
      get players() { return total.value; },
      get difficulty() { return skill.value; }
    };
  }
  window.GamesChestPlayerSetup = Object.freeze({ mount });
})();
