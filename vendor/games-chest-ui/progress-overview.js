/* Games supply counts and dialog content. */
(() => {
  const copy = {
    pl: ['Moje postępy', 'Zamknij', 'Wygrane partie', 'Ukończone partie', 'Puchary za cele dzienne', 'Odblokowane nagrody', 'Następna nagroda'],
    en: ['My progress', 'Close', 'Games won', 'Completed games', 'Daily goal trophies', 'Unlocked rewards', 'Next reward'],
    de: ['Mein Fortschritt', 'Schließen', 'Gewonnene Spiele', 'Abgeschlossene Spiele', 'Pokale für Tagesziele', 'Freigeschaltete Belohnungen', 'Nächste Belohnung'],
    es: ['Mi progreso', 'Cerrar', 'Partidas ganadas', 'Partidas completadas', 'Trofeos de objetivos diarios', 'Recompensas desbloqueadas', 'Próxima recompensa'],
    fr: ['Ma progression', 'Fermer', 'Parties gagnées', 'Parties terminées', 'Trophées des objectifs quotidiens', 'Récompenses débloquées', 'Prochaine récompense'],
    it: ['I miei progressi', 'Chiudi', 'Partite vinte', 'Partite completate', 'Trofei degli obiettivi giornalieri', 'Premi sbloccati', 'Prossimo premio'],
    uk: ['Мій поступ', 'Закрити', 'Виграні партії', 'Завершені партії', 'Кубки за щоденні цілі', 'Відкриті нагороди', 'Наступна нагорода'],
    ar: ['تقدّمي', 'إغلاق', 'المباريات الفائزة', 'المباريات المكتملة', 'كؤوس الأهداف اليومية', 'المكافآت المفتوحة', 'المكافأة التالية'],
    hi: ['मेरी प्रगति', 'बंद करें', 'जीते गए खेल', 'पूरे हुए खेल', 'दैनिक लक्ष्य की ट्रॉफ़ियाँ', 'अनलॉक हुए इनाम', 'अगला इनाम'],
    'zh-Hans': ['我的进度', '关闭', '获胜局数', '已完成的对局', '每日目标奖杯', '已解锁奖励', '下一项奖励'],
  };
  const icons = { wins: '🏆', completed: '✓', dailyTrophies: '🏆' };

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }

  function counter(symbol) {
    const node = element('span', 'gc-progress-overview__counter');
    const icon = element('span', '', symbol);
    const value = element('bdi');
    node.setAttribute('aria-hidden', 'true');
    node.append(icon, value);
    return { node, icon, value };
  }

  function mount({ trigger, dialog, metricsList, beforeOpen, onOpen, onClose }) {
    trigger.type = 'button';
    trigger.classList.add('gc-progress-overview__trigger');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);

    const row = element('span', 'gc-progress-overview__row');
    row.translate = false;
    const title = element('strong', 'gc-progress-overview__name');
    const primaryCounter = counter();
    const rewardCounter = counter('🎁');
    const chevron = element('span', 'gc-progress-overview__chevron', '›');
    chevron.setAttribute('aria-hidden', 'true');
    row.append(title, primaryCounter.node, rewardCounter.node, chevron);
    trigger.prepend(row);

    dialog.classList.add('gc-progress-overview');
    const header = element('div', 'gc-progress-overview__header');
    header.translate = false;
    const heading = element('h2');
    heading.id = dialog.getAttribute('aria-labelledby') || dialog.id + '-title';
    dialog.setAttribute('aria-labelledby', heading.id);
    const form = element('form');
    form.method = 'dialog';
    const close = element('button', 'gc-dialog-button gc-dialog-close', '×');
    close.type = 'submit';
    close.autofocus = true;
    form.append(close);
    header.append(heading, form);

    const body = element('div', 'gc-progress-overview__body');
    body.tabIndex = 0;
    const nextReward = element('p', 'gc-progress-overview__next');
    nextReward.translate = false;
    const nextName = element('strong');
    const nextCount = element('bdi');
    const nextDetail = element('span');
    nextReward.append(nextName, nextCount, nextDetail);
    body.append(nextReward, ...dialog.childNodes);
    dialog.replaceChildren(header, body);

    let paintMetrics = () => {};
    metricsList?.classList.add('gc-progress-overview__metrics');
    trigger.addEventListener('click', () => {
      beforeOpen?.();
      paintMetrics();
      body.scrollTop = 0;
      dialog.showModal();
      onOpen?.();
    });
    dialog.addEventListener('close', () => {
      if (!dialog.open) {
        trigger.focus();
        onClose?.();
      }
    });

    return function render({ language, primary, rewards, metrics, description = [] }) {
      const [name, closeLabel, wins, completed, trophies, rewardLabel, nextLabel] = copy[language] ?? copy.en;
      const number = new Intl.NumberFormat(language);
      const kindLabels = { wins, completed, dailyTrophies: trophies };
      const primaryValue = number.format(primary.count);
      if (metricsList && metrics) {
        paintMetrics = () => {
          metricsList.replaceChildren(...metrics().map(([label, count]) => {
            const row = element('div', 'stat');
            row.append(element('dt', '', label ?? completed), element('dd', '', number.format(count)));
            return row;
          }));
        };
        if (dialog.open) paintMetrics();
      }

      title.textContent = heading.textContent = name;
      close.setAttribute('aria-label', closeLabel);
      primaryCounter.icon.textContent = icons[primary.kind];
      primaryCounter.value.textContent = primaryValue;
      const accessible = [name, kindLabels[primary.kind] + ': ' + primaryValue];

      rewardCounter.node.hidden = !rewards?.total;
      if (rewards?.total) {
        const fraction = number.format(rewards.unlocked) + '/' + number.format(rewards.total);
        rewardCounter.value.textContent = fraction;
        accessible.push(rewardLabel + ': ' + fraction);
      }
      trigger.setAttribute('aria-label', [...accessible, ...description].join(' · '));

      const next = rewards?.next;
      nextReward.hidden = !next;
      if (next) {
        nextName.textContent = nextLabel + ' · ' + next.name;
        nextCount.hidden = next.goal == null;
        nextCount.textContent = next.goal == null ? '' : number.format(next.count) + '/' + number.format(next.goal);
        nextDetail.hidden = !next.detail;
        nextDetail.textContent = next.detail ?? '';
      }
    };
  }

  window.GamesChestProgressOverview = { mount };
})();
