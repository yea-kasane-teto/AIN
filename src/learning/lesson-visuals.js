// Move the original nodes so descriptions, table semantics and event handlers survive.
export function prepareVisual(section, panel) {
  const visual = section.querySelector('.hierarchy-panel, .pipeline, .shape-card, .ml-flow, .dl-training-loop, .lesson-plot, .dl-table-wrap');
  const flows = section.querySelectorAll('.feature-flow');
  if (flows.length) {
    for (const flow of flows) {
      const title = document.createElement('h4');
      title.textContent = flow.closest('article').querySelector('h4').textContent;
      panel.append(title, flow);
    }
  } else if (visual) {
    panel.append(visual);
  } else {
    return false;
  }
  panel.classList.add('reading-visual');
  return true;
}

// A second view follows a specific paragraph. Keep manual choices until the
// reader crosses that paragraph again, including when scrolling backwards.
export function tableView(section, panel, stage, views) {
  const table = section.querySelector('.dl-table-wrap, .ml-table-wrap') ||
    panel.querySelector('.hierarchy-table-wrap');
  if (!table) return;
  const editable = table.classList.contains('ml-table-wrap');
  const cue = section.querySelector('.definition-card:last-child, #dataForm, #stability .dl-worked-example') ||
    table.previousElementSibling;
  const mobile = matchMedia('(max-width: 960px)');
  const end = section.querySelector('#fit, .experiment-comparison');
  const alternate = document.createElement('div');
  alternate.id = panel.id + '-table';
  alternate.className = 'reading-lab reading-visual';
  alternate.tabIndex = 0;
  alternate.setAttribute('role', 'region');
  alternate.setAttribute('aria-label', table.querySelector('caption, h4').textContent.trim());
  alternate.append(table);
  views.append(alternate);

  const picker = document.createElement('div');
  picker.className = 'visual-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', '시각 자료 선택');
  stage.insertBefore(picker, views);
  const primary = panel.querySelector('.hierarchy-panel') ? '포함 관계도'
    : panel.querySelector('.dl-training-loop') ? '학습 순서' : '그래프';
  const buttons = [primary, editable ? '학습 데이터' : '비교표'].map((label, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-controls', i ? alternate.id : panel.id);
    button.addEventListener('click', () => display(i === 1));
    picker.append(button);
    return button;
  });
  function display(useTable) {
    panel.hidden = panel.inert = useTable;
    alternate.hidden = alternate.inert = !useTable;
    buttons[0].setAttribute('aria-pressed', String(!useTable));
    buttons[1].setAttribute('aria-pressed', String(useTable));
  }
  if (editable) {
    section.querySelector('#fit').addEventListener('click', () => display(false));
    section.querySelector('#dataForm').addEventListener('submit', () => display(true));
  }

  let previous;
  return {
    activate(active) {
      picker.hidden = !active;
      alternate.hidden = alternate.inert = true;
      previous = undefined;
      if (active) display(false);
    },
    update() {
      // On narrow screens the visible text begins below the pinned visual.
      const bounds = stage.getBoundingClientRect();
      const start = mobile.matches ? bounds.bottom : bounds.top;
      const line = start + Math.min(360, (innerHeight - start) * .5);
      const showTable = cue.getBoundingClientRect().top <= line &&
        (!end || end.getBoundingClientRect().top > line);
      if (showTable !== previous) display(showTable);
      previous = showTable;
    },
  };
}
