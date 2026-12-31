import { areaIcon } from '../components/learningTheme.js';
import { areaById, areaLessons, areaLink, hasAnchor, lessonAnchor, lessonById, lessonLink, lessons } from '../data/curriculum.js';
import { lessonSummary } from './summary.js';
import { prerequisites } from '../data/prerequisites.js';
import { assignments } from '../data/assignments.js';
import { getProgress, observeProgress, saveProgress, updateLesson } from './progress.js';
import { progressText, watchStorageNotice } from './progress-view.js';
import { mountExperiments } from './experiments.js';
import { arrangeReadingLabs } from './reading-lab.js';

const anchorFromUrl = () => {
  try { return lessonAnchor(decodeURIComponent(location.hash.slice(1))); } catch { return '\uFFFD'; }
};

function reviewLink(target, anchor, origin, originAnchor) {
  const context = new URLSearchParams({ from: origin.id, at: originAnchor });
  return lessonLink(target, anchor, context);
}

async function mountLesson() {
  const main = document.querySelector('#main-content');
  const area = areaById(document.body.dataset.area);
  const availableLessons = areaLessons(area.id);
  const params = new URLSearchParams(location.search);
  const anchor = anchorFromUrl();
  const requested = params.get('lesson');
  const selected = availableLessons.find((item) => item.id === requested);
  const linked = !requested && availableLessons.find((item) => item.topics.some((topic) => topic.id === anchor));
  const lesson = selected || linked || availableLessons[0];
  if (!lesson) return;
  const content = document.querySelector('#lessonContent');

  if (area.id === 'base') {
    const { renderBaseLesson } = await import('./base/lessons/base-01.js');
    renderBaseLesson(content);
  }
  const loadLab = {
    'models-01': () => import('./models/cnn.js'),
    'models-02': () => import('./models/rnn.js'),
    'models-03': () => import('./models/lstm.js'),
    'models-04': () => import('./models/attention.js'),
    'models-05': () => import('./models/transformer.js'),
    'advanced-04': () => import('./advanced/anomaly.js'),
  };
  await loadLab[lesson.id]?.();
  main.dataset.lesson = lesson.id;
  for (const section of content.querySelectorAll('[data-searchable]')) {
    if (!lesson.topics.some((topic) => topic.id === section.id)) {
      section.hidden = true;
      continue;
    }
    const title = section.querySelector('.section-title-row h3');
    if (title) {
      const heading = document.createElement('h2');
      heading.id = title.id;
      heading.innerHTML = title.innerHTML;
      title.replaceWith(heading);
    }
  }

  const origin = lessonById(params.get('from'));
  const originAnchor = lessonAnchor(params.get('at') || 'lesson-start');
  const returnLink = origin && hasAnchor(origin, originAnchor) ?
    `<div class="return-row"><a class="ain-button secondary" href="${lessonLink(origin, originAnchor)}">← 이전 학습 위치로 돌아가기</a></div>` : '';

  for (const topic of lesson.topics) {
    const targetSection = document.getElementById(topic.id);
    if (!targetSection) continue;
    const links = (prerequisites[lesson.id + '/' + topic.id] || []).map(([id, anchor, label]) => {
      const target = lessonById(id);
      return target && hasAnchor(target, anchor) ?
        `<li><a href="${reviewLink(target, anchor, lesson, topic.id)}">${label}</a></li>` :
        `<li>${label} · 준비 중 또는 이동된 개념 · <a href="./roadmap.html">공개 차시 보기</a></li>`;
    });
    if (links.length) targetSection.querySelector('.section-title-row').insertAdjacentHTML('afterend',
      `<aside class="prerequisite"><strong>선수 개념 복습</strong><ul>${links.join('')}</ul></aside>`);
    if (returnLink && topic.id === anchor) {
      targetSection.querySelector('.section-title-row').insertAdjacentHTML('afterend', returnLink);
      targetSection.insertAdjacentHTML('beforeend', returnLink);
    }
  }

  const task = assignments[lesson.id];
  const readingSections = [
    ['lesson-start', '차시 소개'],
    ...lesson.topics.map(({ id, title }) => [id, title]),
    ['summary', '핵심 정리'],
    ['assignment', '적용 과제'],
    ['completion', '학습 완료'],
  ].filter(([id]) => hasAnchor(lesson, id));
  const index = lessons.indexOf(lesson);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const nextInArea = next?.areaId === lesson.areaId;
  const unavailable = (requested && !selected) ||
    (anchor && !hasAnchor(lesson, anchor) && !['top', 'main-content'].includes(anchor));
  const requestedAnchor = unavailable ? 'lesson-start' : anchor;

  document.title = lesson.title + ' | AIN';
  main.insertAdjacentHTML('afterbegin', `
    <div class="course-start" id="lesson-start" tabindex="-1">
      <nav class="breadcrumb" aria-label="현재 위치"><a href="./">홈</a><span aria-hidden="true">/</span><a href="${areaLink(area.id)}">${area.title}</a><span aria-hidden="true">/</span><span aria-current="page">${lesson.title}</span></nav>
      <header class="lesson-intro">
        <div class="lesson-figure" aria-hidden="true">${areaIcon(area)}</div>
        <p class="lesson-meta">${area.title} ${availableLessons.indexOf(lesson) + 1}차시 <span>약 ${lesson.minutes}분</span></p>
        <h1 id="lesson-title">${lesson.title}</h1>
        <dl class="lesson-goals"><div><dt>학습 목표</dt><dd>${lesson.goal}</dd></div><div><dt>선수 개념</dt><dd>${lesson.prerequisite}</dd></div></dl>
        ${returnLink}
      </header>
      ${unavailable ? '<p class="storage-message">요청한 차시 또는 소주제를 찾을 수 없어 이 차시의 시작을 열었어요. <a href="./roadmap.html">공개 차시 목록</a></p>' : ''}
      ${params.has('from') && !returnLink ? '<p class="storage-message">원래 학습 위치를 찾을 수 없어요. <a href="./roadmap.html">공개 차시 목록</a>에서 이어서 학습할 수 있어요.</p>' : ''}
    </div>`);
  content.insertAdjacentHTML('beforebegin', `
    <div class="lesson-layout">
      <aside class="lesson-outline">
        <p class="outline-heading">이 차시 목차</p>
        <button type="button" class="outline-toggle" aria-expanded="false" aria-controls="lesson-outline">
          목차 <span class="outline-current"></span>
        </button>
        <nav id="lesson-outline" aria-label="이 차시 목차">
          ${readingSections.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}
        </nav>
      </aside>
    </div>`);
  const layout = content.previousElementSibling;
  layout.append(content);
  const outline = layout.querySelector('.lesson-outline');
  content.querySelectorAll('svg[role="img"][viewBox]').forEach((graph) => {
    const width = Number(graph.getAttribute('viewBox').split(/\s+/)[2]);
    if (width < 400) return;
    const frame = document.createElement('div');
    frame.className = 'graph-scroll';
    frame.tabIndex = 0;
    frame.setAttribute('role', 'region');
    frame.setAttribute('aria-label', graph.getAttribute('aria-label') || '가중치 업데이트 그래프');
    graph.before(frame);
    frame.append(graph);
  });
  mountExperiments(lesson);
  const labs = arrangeReadingLabs(content);
  content.insertAdjacentHTML('beforeend', `
    ${lessonSummary(lesson.id)}
    ${task ? '<section class="lesson-section assignment" id="assignment"></section>' : ''}
    ${returnLink}
    <section class="lesson-section completion" id="completion">
      <h2>학습 완료</h2>
      <div class="action-row"><button type="button" class="ain-button" id="completeLesson" aria-pressed="false">이 차시 학습 완료</button><span id="completionStatus" role="status"></span></div>
      ${progressText()}
      <nav class="lesson-pagination" aria-label="이전과 다음 차시">
        <a class="ain-button secondary" href="${previous ? lessonLink(previous) : areaLink(area.id)}">← ${previous ? previous.title : '영역 목록'}</a>
        <a class="ain-button secondary" href="${nextInArea ? lessonLink(next) : areaLink(area.id)}">${nextInArea ? next.title : '영역 목록'} →</a>
        ${next && !nextInArea ? `<a class="ain-button secondary" href="${lessonLink(next)}">다음 영역 · ${areaById(next.areaId).title} →</a>` : ''}
      </nav>
    </section>`);

  const completeButton = document.querySelector('#completeLesson');
  const completionStatus = document.querySelector('#completionStatus');
  function drawCompletion() {
    const complete = getProgress().lessons[lesson.id]?.complete === true;
    completeButton.textContent = complete ? '완료 표시 취소' : '이 차시 학습 완료';
    completeButton.setAttribute('aria-pressed', String(complete));
    completionStatus.textContent = complete ? '이 차시를 완료했어요.' : '';
  }
  if (task) mountAssignment(document.querySelector('#assignment'), lesson, task);
  drawCompletion();
  observeProgress(drawCompletion);
  completeButton.addEventListener('click', () => {
    updateLesson(lesson.id, { complete: getProgress().lessons[lesson.id]?.complete !== true });
  });

  setupReadingPosition(lesson, readingSections.map(([id]) => id), requestedAnchor, outline, labs);
}

function mountAssignment(section, lesson, task) {
  section.innerHTML = `
    <h2>적용 과제 · ${task.title}</h2>
    <p><strong>사용할 입력</strong> · ${task.input}</p>
    <ol>${task.steps.map((step) => `<li>${step}</li>`).join('')}</ol>
    <div class="action-row">${task.labs.map(([id, anchor, label]) => {
      const target = lessonById(id);
      return `<a class="ain-button secondary" href="${target === lesson ? '#' + anchor : reviewLink(target, anchor, lesson, 'assignment')}">${label} 열기</a>`;
    }).join('')}</div>
    <details><summary>자기 점검 기준</summary><p>${task.check}</p></details>
    <label class="assignment-check"><input type="checkbox"> 실험을 마치고 결과를 내 말로 설명했어요.</label>
    <p class="muted">과제 기록은 차시 완료와 별도로 저장돼요.</p>`;
  const check = section.querySelector('input');
  const refresh = () => { check.checked = getProgress().assignments[lesson.id] === true; };
  check.addEventListener('change', () => {
    const checked = check.checked;
    saveProgress((state) => { state.assignments[lesson.id] = checked; });
  });
  observeProgress(refresh);
  refresh();
}

function setupReadingPosition(lesson, anchors, initialAnchor, outline, labs) {
  const header = document.querySelector('[data-site-header]');
  const targets = anchors.map((id) => document.getElementById(id)).filter(Boolean);
  const links = [...outline.querySelectorAll('nav a')];
  const toggle = outline.querySelector('button');
  const currentLabel = toggle.querySelector('.outline-current');
  let current = '';
  let frame;
  let anchorScrollY;

  function setPosition(id) {
    if (id === current) return;
    current = id;
    labs.select(id);
    links.forEach((link) => {
      if (link.hash === '#' + id) {
        link.setAttribute('aria-current', 'location');
        currentLabel.textContent = link.textContent;
      } else link.removeAttribute('aria-current');
    });
    saveProgress((state) => {
      state.last = { lessonId: lesson.id, anchor: id };
      state.lessons[lesson.id] = { ...state.lessons[lesson.id], visited: true };
    });
  }

  function moveTo(id, focus = false) {
    const target = targets.find((element) => element.id === id);
    if (!target) return false;
    setPosition(id);
    if (focus) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    target.scrollIntoView();
    anchorScrollY = window.scrollY;
    labs.reveal();
    return true;
  }

  function onScroll() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      labs.reveal();
      if (window.scrollY === anchorScrollY) return;
      anchorScrollY = undefined;
      const line = header.getBoundingClientRect().bottom + toggle.offsetHeight + 26;
      const currentTarget = targets.findLast((element) => {
        const top = element.getBoundingClientRect().top;
        if (!element.classList.contains('reading-step')) return top <= line;
        // The mobile stage occupies the top of the reading area.
        const start = parseFloat(getComputedStyle(element).scrollMarginTop);
        return top <= start + (innerHeight - start) * .28;
      });
      setPosition(currentTarget?.id || 'lesson-start');
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('hashchange', () => {
    const anchor = anchorFromUrl();
    if (!anchor) moveTo('lesson-start');
    else moveTo(anchor, true);
  });
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') === 'false'));
  });
  document.addEventListener('click', (event) => {
    if (!outline.contains(event.target)) toggle.setAttribute('aria-expanded', 'false');
  });
  outline.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !outline.contains(event.relatedTarget)) toggle.setAttribute('aria-expanded', 'false');
  });
  outline.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true' && toggle.offsetWidth) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
  });
  [...links, ...document.querySelectorAll('.lab-bar a, .lab-start')].forEach((link) => link.addEventListener('click', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    toggle.setAttribute('aria-expanded', 'false');
    if (link.hash === location.hash) moveTo(link.hash.slice(1), true);
  }));
  if (!moveTo(initialAnchor)) {
    setPosition('lesson-start');
    labs.reveal();
  }
}

await mountLesson();
watchStorageNotice();
