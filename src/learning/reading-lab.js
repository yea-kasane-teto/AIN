import { prepareVisual, tableView } from './lesson-visuals.js';

// Keep each experiment mounted so switching topics preserves inputs and comparisons.
function splitLab(section) {
  const panel = document.createElement('div');
  panel.className = 'reading-lab';
  panel.id = 'lab-' + section.id;
  panel.tabIndex = 0;
  panel.setAttribute('role', 'region');
  const comparison = section.querySelector('.experiment-comparison');
  panel.setAttribute('aria-label', section.querySelector('h2').textContent.trim() + (comparison ? ' 실험' : ' 자료'));
  const supplement = section.querySelector('.dl-supplement');
  const experiment = section.querySelector('.experiment-card');
  const dataLab = section.querySelector('.ml-lab');

  if (supplement) {
    const body = supplement.querySelector('.dl-supplement-body');
    const prose = section.querySelector('.dl-prose');
    prose.prepend(body.querySelector('.mission'), supplement, body.querySelector('.dl-observe'), body.querySelector('.dl-takeaway'));
    supplement.open = true;
    const visual = body.querySelector('.dl-lab > .dl-panel:not(.dl-control-panel)');
    if (visual) {
      panel.append(visual);
    } else {
      // Stability and dropout keep the visualization inside the controls.
      panel.append(...body.querySelectorAll('.dl-gradient-meter, .graph-scroll, .dl-dropout-readout, .dl-caption'));
    }
  } else if (experiment) {
    const results = experiment.querySelector('.result-panel');
    if (results) {
      experiment.before(experiment.querySelector('.experiment-intro'), experiment.querySelector('.mission'));
      panel.append(results);
      experiment.after(...results.querySelectorAll('.experiment-equation, .experiment-note'));
    } else {
      experiment.closest('.lesson-grid').before(experiment.querySelector('.mission'));
      panel.append(experiment);
    }
  } else if (dataLab) {
    panel.append(dataLab.querySelector('.ml-visual-panel'));
  } else if (section.querySelector('.ml-toolbar')) {
    panel.append(section.querySelector('.ml-charts'));
  } else if (!prepareVisual(section, panel)) {
    return;
  }

  const text = document.createElement('div');
  text.className = 'reading-text';
  comparison?.remove();
  text.append(...section.children);
  section.append(text);
  if (comparison) section.append(comparison);
  section.classList.add('reading-step');
  return panel;
}

const labels = {
  concepts: '포함 관계', features: '특징', pipeline: '학습 과정', experiment: '실험',
  vectors: '벡터', tensors: '텐서', intro: '예측 직선', principle: '손실',
  forward: '순전파', loss: '손실 함수', stability: '기울기 안정화',
  patterns: '회귀 직선', training: '반복 학습',
  network: '신경망 구조', activation: '활성화 함수',
  'gradient-descent': '경사하강법', backprop: '역전파',
  convolution: '합성곱', pooling: '풀링',
  recurrence: '은닉 상태', 'long-dependency': '장기 의존성',
  gates: '게이트', 'long-memory': '기억 유지',
  'attention-weights': '가중치', 'self-attention': '셀프 어텐션',
  'position-info': '위치 정보', 'causal-mask': '마스크',
  'anomaly-score': '이상 점수', 'alert-threshold': '경보 기준',
};

function mountSequence(steps, intro) {
  const sequence = document.createElement('div');
  sequence.className = 'lab-sequence';
  const stage = document.createElement('div');
  stage.className = 'lab-stage';
  const story = document.createElement('div');
  story.className = 'lab-story';
  const bar = document.createElement('div');
  bar.className = 'lab-bar';
  const views = document.createElement('div');
  views.id = 'views-' + steps[0].section.id;
  views.className = 'lab-views';
  steps[0].section.before(sequence);
  if (intro) {
    sequence.classList.add('lab-opening');
    sequence.append(intro);
    const start = document.createElement('a');
    start.className = 'lab-start';
    start.href = '#' + steps[0].section.id;
    start.textContent = steps[0].section.querySelector('.experiment-comparison') ? '실험 시작하기' : '학습 시작하기';
    intro.querySelector('.lesson-intro').append(start);
  }
  sequence.append(stage, story);
  stage.append(bar, views);

  const links = [];
  steps.forEach((step, index) => {
    const { section, panel } = step;
    story.append(section);
    views.append(panel);
    step.table = tableView(section, panel, stage, views);
    if (steps.length === 1) return;
    const link = document.createElement('a');
    link.href = '#' + section.id;
    link.textContent = labels[section.id] || section.querySelector('h2').textContent;
    link.setAttribute('aria-controls', panel.id);
    link.dataset.number = String(index + 1).padStart(2, '0');
    bar.append(link);
    links.push(link);
  });
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'lab-toggle';
  toggle.setAttribute('aria-controls', views.id);
  toggle.setAttribute('aria-expanded', 'true');
  const noun = steps.every(({ section }) => section.querySelector('.experiment-comparison')) ? '실험' : '자료';
  toggle.textContent = noun + ' 접기';
  toggle.addEventListener('click', () => {
    const folded = sequence.classList.toggle('is-folded');
    toggle.setAttribute('aria-expanded', String(!folded));
    toggle.textContent = noun + (folded ? ' 펼치기' : ' 접기');
  });
  bar.append(toggle);

  let current;
  function show(index) {
    if (current === index) return;
    current = index;
    steps.forEach(({ panel, table }, i) => {
      panel.hidden = i !== index;
      panel.inert = panel.hidden;
      table?.activate(i === index);
      if (!links.length) return;
      if (i === index) links[i].setAttribute('aria-current', 'step');
      else links[i].removeAttribute('aria-current');
    });
  }
  show(0);
  // The cover and graph share a grid row on wide screens. Measure the
  // scrolling text, not the sticky graph, so reversing a scroll retraces it.
  const wide = matchMedia('(min-width: 961px)');
  let lastProgress;
  const controller = {
    select(id) {
      if (id === 'lesson-start') return show(0);
      const index = steps.findIndex(({ section }) => section.id === id);
      if (index >= 0) {
        show(index);
        steps[index].table?.update();
      }
    },
    reveal() {
      steps[current].table?.update();
      const cover = wide.matches && intro;
      const edge = (cover ? story : stage).getBoundingClientRect().top;
      const distance = cover ? stage.offsetHeight : Math.min(stage.offsetHeight, innerHeight * .6);
      const progress = Math.max(0, Math.min(1, (innerHeight - edge) / distance));
      const inactive = Boolean(cover && progress < .42);
      if (stage.inert !== inactive) stage.inert = inactive;
      if (progress === lastProgress) return;
      lastProgress = progress;
      sequence.style.setProperty('--reveal', progress);
    },
  };
  return controller;
}

export function arrangeReadingLabs(content) {
  const first = content.querySelector('[data-searchable]:not([hidden])');
  const intro = document.getElementById('lesson-start');
  const groups = [];
  let group;
  for (const section of content.querySelectorAll('[data-searchable]:not([hidden])')) {
    const panel = splitLab(section);
    if (!panel) {
      group = null;
      continue;
    }
    if (!group) {
      group = [];
      groups.push(group);
    }
    group.push({ section, panel });
  }
  const sequences = groups.map((steps) => mountSequence(steps,
    steps[0].section === first ? intro : null));
  return {
    select: (id) => sequences.forEach((sequence) => sequence.select(id)),
    reveal: () => sequences.forEach((sequence) => sequence.reveal()),
  };
}
