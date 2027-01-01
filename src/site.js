import { areas, areaById, areaLessons, areaLink, hasAnchor, lessonById, lessonLink, lessons } from './data/curriculum.js';
import { areaIcon, conceptDiagram } from './components/learningTheme.js';
import { areaProgress, getProgress, observeProgress } from './learning/progress.js';
import { progressText, watchStorageNotice } from './learning/progress-view.js';
import { mountSearch, searchExamples } from './learning/search.js';

const page = document.body.dataset.page;
const main = document.querySelector('#main-content');

function setupIntroBanner(banner) {
  const controls = banner.querySelector('.intro-controls');
  const track = banner.querySelector('.intro-slides');
  const choices = [...controls.querySelectorAll('[aria-controls]')];
  const slides = choices.map(button => document.getElementById(button.getAttribute('aria-controls')));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let drag;
  let inView = false;
  let pointerInside = false;
  let advanceTimer;

  // Give each introduction a full reading interval after any interaction.
  function scheduleAdvance() {
    clearTimeout(advanceTimer);
    if (!inView || document.hidden || reducedMotion.matches || pointerInside || drag) return;
    if (track.matches(':focus-within') || controls.querySelector(':focus-visible')) return;
    advanceTimer = setTimeout(() => show(index + 1, true), 6000);
  }

  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .25;
    scheduleAdvance();
  }, { threshold: .25 }).observe(track);
  document.addEventListener('visibilitychange', scheduleAdvance);
  reducedMotion.addEventListener('change', scheduleAdvance);
  banner.addEventListener('focusin', scheduleAdvance);
  banner.addEventListener('focusout', scheduleAdvance);
  banner.addEventListener('pointerenter', () => {
    pointerInside = true;
    scheduleAdvance();
  });
  banner.addEventListener('pointerleave', () => {
    pointerInside = false;
    scheduleAdvance();
  });

  // Keep the previous and next introductions just outside the visible slide.
  function positionSlides() {
    slides.forEach((slide, i) => {
      slide.dataset.side = i === index ? 'current' : i === (index + 1) % slides.length ? 'next' : 'prev';
    });
  }
  positionSlides();

  function show(next, automatic = false) {
    const target = (next + slides.length) % slides.length;
    if (target === index) return;
    slides.forEach((slide, i) => {
      slide.toggleAttribute('data-leaving', i === index);
      slide.inert = i !== target;
      choices[i].setAttribute('aria-pressed', String(i === target));
    });
    index = target;
    positionSlides();
    controls.querySelector('[role=status]').textContent = automatic ? ''
      : `${index + 1} / ${slides.length} · ${choices[index].getAttribute('aria-label')}`;
    scheduleAdvance();
  }

  choices.forEach((button, i) => button.addEventListener('click', () => show(i)));
  controls.querySelector('[data-prev]').addEventListener('click', () => show(index - 1));
  controls.querySelector('[data-next]').addEventListener('click', () => show(index + 1));
  controls.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowLeft' ? -1 : 1));
    if (choices.includes(event.target)) choices[index].focus({ preventScroll: true });
  });

  const isControl = target => target.closest('input, button, a, label');
  banner.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || isControl(event.target)) return;
    const width = (track.clientWidth + slides[index].offsetWidth) / 2;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width, dx: 0 };
    banner.setPointerCapture(event.pointerId);
  });
  banner.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!track.hasAttribute('data-dragging')) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) {
        drag = null;
        return;
      }
      track.setAttribute('data-dragging', '');
    }
    drag.dx = Math.max(-drag.width, Math.min(dx, drag.width));
    track.style.setProperty('--drag-x', `${drag.dx}px`);
  });

  function finishDrag(event) {
    if (event.pointerId !== drag?.id) return;
    const { dx, width } = drag;
    drag = null;
    if (!track.hasAttribute('data-dragging')) return;
    track.removeAttribute('data-dragging');
    track.style.removeProperty('--drag-x');
    if (event.type === 'pointerup' && Math.abs(dx) >= Math.min(72, width * .12)) {
      show(index + (dx < 0 ? 1 : -1));
    } else {
      // Return the exposed neighbor to its resting position on a short drag.
      const side = dx < 0 ? 'next' : 'prev';
      slides.forEach(slide => slide.toggleAttribute('data-leaving', slide.dataset.side === side));
    }
  }
  banner.addEventListener('pointerup', finishDrag);
  banner.addEventListener('pointercancel', finishDrag);
  banner.addEventListener('lostpointercapture', finishDrag);

  // A trackpad swipe emits a burst of wheel events, including momentum.
  let distance = 0;
  let lastWheel = -Infinity;
  banner.addEventListener('wheel', event => {
    if (drag || event.ctrlKey || isControl(event.target) || Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.3) return;
    event.preventDefault();
    if (event.timeStamp - lastWheel > 180) distance = 0;
    lastWheel = event.timeStamp;
    if (Math.abs(distance) >= 48) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
    distance += event.deltaX * unit;
    if (Math.abs(distance) >= 48) show(index + Math.sign(distance));
  }, { passive: false });
}

async function mountHome() {
  const [{ teamSection }, { mountHomeExperiment }] = await Promise.all([
    import('./components/team.js'),
    import('./learning/home-experiment.js'),
  ]);
  const firstLesson = lessons[0];
  const publicAreas = areas.filter((area) => areaLessons(area.id).length);
  main.insertAdjacentHTML('beforeend', `
    <section class="intro-banner" id="lab" aria-label="AIN 학습 방법" aria-roledescription="슬라이드 쇼">
      <div class="intro-slides">
        <section class="mini-lab" id="intro-lab" data-home-experiment aria-labelledby="home-lab-title"></section>
        <section class="home-feature home-visuals" id="intro-visuals" aria-labelledby="home-visuals-title" inert>
          <div>
            <h2 id="home-visuals-title">그림으로 더 쉽게 이해하는 AI 개념</h2>
            <a class="text-link" href="${lessonLink(firstLesson, 'concepts')}">AI 기초 수업 보기 <span aria-hidden="true">→</span></a>
          </div>
          ${conceptDiagram()}
        </section>
        <section class="home-feature home-search" id="intro-search" aria-labelledby="home-search-title" inert>
          <h2 id="home-search-title">궁금한 AI 개념을 검색해 보세요</h2>
          <form class="study-search" role="search" action="./search.html" aria-labelledby="home-search-title">
            <label class="visually-hidden" for="home-query">찾고 싶은 AI 개념</label>
            <input id="home-query" type="search" name="q" placeholder="예: 역전파, 벡터 내적" required>
            <button class="ain-button" type="submit">검색</button>
            <div class="home-search-examples">
              ${searchExamples.map(term => `<a href="./search.html?q=${encodeURIComponent(term)}">${term}</a>`).join('')}
            </div>
          </form>
        </section>
      </div>
      <div class="intro-controls">
        <button type="button" data-prev aria-label="이전 소개"></button>
        <div class="intro-choices" role="group" aria-label="소개 선택">
          <button type="button" aria-controls="intro-lab" aria-label="직접 실험" aria-pressed="true"></button>
          <button type="button" aria-controls="intro-visuals" aria-label="개념 그림" aria-pressed="false"></button>
          <button type="button" aria-controls="intro-search" aria-label="개념 검색" aria-pressed="false"></button>
        </div>
        <button type="button" data-next aria-label="다음 소개"></button>
        <span class="visually-hidden" role="status"></span>
      </div>
    </section>
    <div class="home-details">
      <section class="home-areas" id="roadmap" aria-labelledby="areas-title">
        <header class="home-areas-heading">
          <h2 id="areas-title">무엇을 배우나요?</h2>
          <a href="./roadmap.html" class="text-link">전체 로드맵 보기</a>
        </header>
        <ol class="home-area-list">
          ${publicAreas.map((area) => `<li><a href="${areaLink(area.id)}">
            <span class="unit-icon">${areaIcon(area)}</span>
            <strong>${area.title}</strong>
            <p>${area.description}</p>
            <span class="area-lesson-count">${areaLessons(area.id).length}개 차시</span>
          </a></li>`).join('')}
        </ol>
      </section>
      <section class="home-progress" aria-labelledby="home-progress-title">
        <div>
          <h2 id="home-progress-title">나의 학습 진도</h2>
          <p data-home-location hidden></p>
          ${progressText()}
        </div>
        <div class="home-progress-meter">
          <p><strong data-complete-count>0</strong> / ${lessons.length}차시 완료</p>
          <progress max="${lessons.length}" value="0" aria-label="전체 차시 완료 수"></progress>
        </div>
      </section>
      ${teamSection()}
    </div>`);

  mountHomeExperiment(main.querySelector('[data-home-experiment]'), lessonLink(firstLesson, 'experiment'));
  setupIntroBanner(main.querySelector('.intro-banner'));
  const action = main.querySelector('[data-home-action]');
  const lastLocation = main.querySelector('[data-home-location]');
  const count = main.querySelector('[data-complete-count]');
  const progress = main.querySelector('progress');

  function refresh() {
    const state = getProgress();
    const last = lessonById(state.last?.lessonId);
    const anchor = last && hasAnchor(last, state.last.anchor) ? state.last.anchor : '';
    const done = lessons.filter(({ id }) => state.lessons[id]?.complete === true).length;

    action.href = last ? lessonLink(last, anchor) : state.last ? './roadmap.html' : lessonLink(firstLesson);
    action.textContent = last ? '이어서 학습하기' : state.last ? '공개 차시 찾아보기' : '처음 시작하기';
    lastLocation.hidden = !state.last;
    if (last) {
      const note = state.last.anchor && !anchor ? ' (차시 시작에서 이어가요.)' : '';
      lastLocation.textContent = `마지막 차시 / ${areaById(last.areaId).title} / ${last.title}${note}`;
    } else {
      lastLocation.textContent = state.last ? '지난 차시를 찾을 수 없어요. 로드맵에서 차시를 골라 주세요.' : '';
    }
    count.textContent = done;
    progress.value = done;
  }

  refresh();
  observeProgress(refresh);
  const section = location.hash === '#intro' ? '#lab' : location.hash;
  if (['#roadmap', '#lab', '#team'].includes(section)) main.querySelector(section).scrollIntoView();
}

function roadmapArea(area, list) {
  const minutes = list.reduce((sum, lesson) => sum + lesson.minutes, 0);
  return `
    <details class="roadmap-area" id="area-${area.id}" data-area-id="${area.id}">
      <summary class="roadmap-summary">
        <span class="unit-icon">${areaIcon(area)}</span>
        <span class="roadmap-title"><strong>${area.title}</strong><span>${area.description}</span></span>
        <span class="roadmap-area-meta"><span data-area-progress></span><span class="status-chip" data-area-status></span></span>
        <span class="roadmap-chevron" aria-hidden="true"></span>
      </summary>
      <div class="roadmap-area-content">
        <dl class="area-facts">
          <div><dt>선수 지식</dt><dd>${area.prerequisite}</dd></div>
          <div><dt>학습 결과</dt><dd>${area.outcome}</dd></div>
          <div><dt>예상 시간</dt><dd>약 ${minutes}분</dd></div>
        </dl>
        <p class="muted" data-legacy-note hidden>이전 영역 완료 기록이 있어요.</p>
        <ol class="area-lessons" aria-label="${area.title} 차시">
          ${list.map((lesson, index) => `<li><a href="${lessonLink(lesson)}">
            <span class="lesson-card-number">${index + 1}차시</span>
            <span class="lesson-card-title"><strong>${lesson.title}</strong><span>${lesson.goal}</span></span>
            <span class="lesson-card-meta"><span data-lesson-state="${lesson.id}"></span><span>약 ${lesson.minutes}분</span></span>
          </a></li>`).join('')}
        </ol>
      </div>
    </details>`;
}

function mountRoadmap() {
  const areaRows = areas.map((area) => [area, areaLessons(area.id)]);
  const upcoming = areaRows.filter(([, list]) => !list.length);
  main.querySelector('.roadmap-heading').insertAdjacentHTML('beforeend', progressText());
  main.insertAdjacentHTML('beforeend', `
    <div class="roadmap-list">${areaRows.filter(([, list]) => list.length).map(([area, list]) => roadmapArea(area, list)).join('')}</div>
    ${upcoming.length ? `<section class="roadmap-upcoming" aria-labelledby="upcoming-title">
      <h2 id="upcoming-title">준비 중인 영역</h2>
      ${upcoming.map(([area]) => `
        <article class="roadmap-area pending" id="area-${area.id}">
          <h3>${area.title}</h3><p>${area.description}</p>
        </article>`).join('')}
    </section>` : ''}`);

  const panels = [...main.querySelectorAll('details[data-area-id]')];
  function refresh() {
    panels.forEach((panel) => {
      const state = areaProgress(panel.dataset.areaId);
      const status = panel.querySelector('[data-area-status]');
      status.dataset.status = state.status;
      status.textContent = state.status;
      panel.querySelector('[data-area-progress]').textContent = `${state.done} / ${state.total}차시 완료`;
      panel.querySelector('[data-legacy-note]').hidden = !state.legacy;
    });
    const record = getProgress().lessons;
    main.querySelectorAll('[data-lesson-state]').forEach((status) => {
      status.textContent = record[status.dataset.lessonState]?.complete === true ? '완료' : '';
    });
  }

  function revealFromHash(open = true) {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.classList.contains('roadmap-area')) return;
    if (open && target instanceof HTMLDetailsElement) target.open = true;
    target.scrollIntoView();
  }

  const remembered = history.state?.roadmapAreas;
  if (Array.isArray(remembered)) panels.forEach((panel) => { panel.open = remembered.includes(panel.dataset.areaId); });
  revealFromHash(!Array.isArray(remembered));
  panels.forEach((panel) => panel.addEventListener('toggle', () => {
    const roadmapAreas = panels.filter((item) => item.open).map((item) => item.dataset.areaId);
    history.replaceState({ ...history.state, roadmapAreas }, '');
  }));
  window.addEventListener('hashchange', () => revealFromHash());
  refresh();
  observeProgress(refresh);
}

if (page === 'home') {
  // The heading and navigation are already interactive while the simulation loads.
  import('./components/hero/hero-scene.js').then(({ mountHeroScene }) => {
    mountHeroScene(main.querySelector('.home-hero'));
  });
  await mountHome();
}
if (page === 'roadmap') mountRoadmap();
if (page === 'search') mountSearch(document.querySelector('#search-content'));
if (page !== 'search') watchStorageNotice();
