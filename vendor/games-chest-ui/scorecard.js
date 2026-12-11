export function mountScorecard(table, { onChoose } = {}) {
  const document = table.ownerDocument;
  const head = table.createTHead();
  const body = table.tBodies[0] ?? table.createTBody();
  const foot = table.createTFoot();
  const rows = new Map();
  let totals = [];

  table.classList.add('gc-scorecard');

  function makeHeading(label, scope) {
    const heading = document.createElement('th');
    heading.scope = scope;
    heading.textContent = label;
    return heading;
  }

  function configure({ categoryLabel, columns, categories, totalLabel, totalPosition = 'bottom' }) {
    head.replaceChildren();
    const top = head.insertRow();
    top.append(makeHeading(categoryLabel, 'col'));
    for (const { label, accessibleLabel, highlight } of columns) {
      const heading = makeHeading(label, 'col');
      heading.dir = 'auto';
      if (accessibleLabel && accessibleLabel !== label) {
        heading.setAttribute('aria-label', accessibleLabel);
        heading.title = accessibleLabel;
      }
      heading.toggleAttribute('data-scorecard-highlight', Boolean(highlight));
      top.append(heading);
    }

    body.replaceChildren();
    rows.clear();
    for (const { id, label, action = false } of categories) {
      const row = body.insertRow();
      const heading = makeHeading(action ? '' : label, 'row');
      row.append(heading);
      let button;
      if (action) {
        button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.dataset.scorecardAction = id;
        button.addEventListener('click', () => onChoose?.(id));
        heading.append(button);
      }
      const cells = columns.map(({ highlight }) => {
        const cell = row.insertCell();
        cell.toggleAttribute('data-scorecard-highlight', Boolean(highlight));
        return cell;
      });
      rows.set(id, { button, cells });
    }

    foot.replaceChildren();
    totals = [];
    if (totalLabel !== undefined) {
      const row = totalPosition === 'top' ? body.insertRow(0) : foot.insertRow();
      row.setAttribute('data-scorecard-total', '');
      row.append(makeHeading(totalLabel, 'row'));
      totals = columns.map(() => row.insertCell());
    }
  }

  function update({ categories, totals: values = [] }) {
    for (const { id, action, cells } of categories) {
      const row = rows.get(id);
      if (row.button && action) {
        row.button.disabled = action.disabled;
        if (action.label) row.button.setAttribute('aria-label', action.label);
        else row.button.removeAttribute('aria-label');
        if (action.selected === undefined) row.button.removeAttribute('aria-pressed');
        else row.button.setAttribute('aria-pressed', String(action.selected));
      }
      for (const [index, cell] of row.cells.entries()) {
        const { text, preview, recent, accessibleLabel } = cells[index];
        if (cell.textContent !== text) cell.textContent = text;
        cell.toggleAttribute('data-scorecard-preview', Boolean(preview));
        cell.toggleAttribute('data-scorecard-recent', Boolean(recent));
        if (accessibleLabel) cell.setAttribute('aria-label', accessibleLabel);
        else cell.removeAttribute('aria-label');
      }
    }
    for (const [index, cell] of totals.entries()) {
      if (cell.textContent !== values[index]) cell.textContent = values[index];
    }
  }

  function focusFirstAction() {
    body.querySelector('[data-scorecard-action]:not(:disabled)')?.focus();
  }

  return { configure, update, focusFirstAction };
}
